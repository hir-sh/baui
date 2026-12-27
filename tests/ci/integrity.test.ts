// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { afterAll, expect, it } from "vitest";

const cwd = mkdtempSync(join(tmpdir(), "ci-gates-"));
const env = { PATH: `${cwd}:/usr/bin:/bin`, HOME: cwd, GITHUB_REPOSITORY_OWNER: "Owner" };
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

const put = (file: string, value: string) => {
	const path = join(cwd, file);
	mkdirSync(dirname(path), { recursive: true });
	writeFileSync(path, value, { mode: 0o755 });
};

const git = (...args: string[]) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();

git("init", "-q", "-b", "main");
git("config", "user.name", "Fixture");
git("config", "user.email", "fixture@example.org");
put("gh", "#!/bin/sh\nprintenv REVIEWS\n");
put("tests/existing.test.ts", "prior test");
put("package.json", '{"version":"0.1.0"}');
git("add", "-A");
const base = git("commit-tree", git("write-tree"), "-m", "Initial tree");

const revision = () => {
	git("add", "-A");
	return git("commit-tree", git("write-tree"), "-p", base, "-m", "Test changes");
};

put("src/example.ts", "export {};");
const source = revision();
renameSync(join(cwd, "tests/existing.test.ts"), join(cwd, "src/example.ts"));
const moved = revision();
const paths = [
	".github/workflows/quality.yml",
	"tools/ci/integrity.js",
	"tools/sensors/verify.ts",
	"vitest.config.ts",
	"e2e/fixture.ts",
	"ref/dashboard.html",
	"api/public.json",
	"baselines/size.json",
	"tests/new\nfile.ts",
	"docs/github.md",
	"docs/design.md",
	"docs/AGENTS.md",
	"docs/CLAUDE.md",
];
for (const path of paths) {
	put(path, "change");
}
const protectedHead = revision();
put("package.json", '{"version":"0.2.0"}');
const bumped = revision();

const check = (head: string, ...reviews: object[]) =>
	spawnSync(process.execPath, [resolve("tools/ci/integrity.js")], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			BASE_SHA: base,
			HEAD_SHA: head,
			GATE_REVIEWERS: "owner, Alice, gate-app[bot]",
			PR_AUTHOR: "Owner",
			REVIEWS: JSON.stringify(reviews.map((review) => [review])),
		},
	});

const commitId = "commit_id";
const approval = { user: { login: "alice" }, state: "APPROVED", [commitId]: protectedHead };

it("lists protected changes from the committed diff, including both sides of renames, regardless of working files", () => {
	expect(check(source).stdout).not.toContain("Protected changes");
	expect(check(moved).stdout).toContain(JSON.stringify("tests/existing.test.ts"));
	const result = check(protectedHead);
	expect(result.stderr).toContain("Ask a gate reviewer");
	for (const path of paths) {
		expect(result.stdout).toContain(JSON.stringify(path));
	}
});

it("requires the gate reviewer's approval of the head commit for unprotected changes too", () => {
	expect(check(source).stderr).toContain("Ask a gate reviewer");
	expect(check(source, { ...approval, user: { login: "Gate-App[bot]" }, [commitId]: source }).status).toBe(0);
});

it.each([{ user: { login: "owner" } }, { user: { login: "other" } }, { state: "DISMISSED" }, { [commitId]: source }])(
	"rejects invalid gate approval %j",
	(change) => {
		expect(check(protectedHead, { ...approval, ...change }).status).toBe(1);
	},
);

it("checks the latest review decision across pages and keeps the seed fixed", () => {
	const decision = (state: string) => check(protectedHead, approval, { ...approval, state });
	expect(decision("COMMENTED").status).toBe(0);
	expect(decision("CHANGES_REQUESTED").status).toBe(1);
	expect(check(bumped, { ...approval, [commitId]: bumped }).stderr).toContain("seed fixed");
});

const publish = (mode: string) =>
	spawnSync("bash", [resolve("tools/ci/publish.sh")], {
		cwd,
		encoding: "utf8",
		env: { ...env, GITHUB_OUTPUT: "output", GITHUB_SHA: base, GITHUB_STEP_SUMMARY: "summary", MODE: mode },
	});

it("reads the exact published version back, fails on different registry bytes and hands the version on", () => {
	const pkg = {
		name: "@owner/baui",
		gitHead: base,
		version: "1.2.3",
		publishConfig: { access: "restricted", registry: "https://npm.pkg.github.com" },
	};
	put("package/package.json", JSON.stringify(pkg));
	execFileSync("tar", ["-czf", "package/verified.tgz", "package/package.json"], { cwd });
	put(
		"npm",
		`#!/bin/bash
set -eu
case "$1 $2" in
	'publish ./package/verified.tgz') cp "$2" registry ;;
	'pack @owner/baui@1.2.3')
		if [[ $MODE == corrupt ]]; then echo changed >>registry; fi
		dest=\${!#}
		cp registry "\${dest#--pack-destination=}/download.tgz" ;;
	*) exit 2 ;;
esac
`,
	);
	expect(publish("corrupt").status).toBe(1);
	expect(publish("same").status).toBe(0);
	expect(readFileSync(join(cwd, "summary"), "utf8")).toContain(`@owner/baui@1.2.3 at ${base}`);
	expect(readFileSync(join(cwd, "output"), "utf8")).toMatch(
		/^name=@owner\/baui\nversion=1\.2\.3\nintegrity=sha512-\S+\n$/u,
	);
});
