// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { linkSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

import { afterEach, expect, it } from "vitest";

import { component, unit } from "../tools/sensors/plan.ts";

const dirs: string[] = [];
afterEach(() => {
	for (const dir of dirs.splice(0)) {
		rmSync(dir, { recursive: true, force: true });
	}
});

const workspace = () => {
	const cwd = mkdtempSync(join(tmpdir(), "ui-proof-"));
	dirs.push(cwd);
	const env = { PATH: process.env["PATH"], HOME: cwd };
	execFileSync("git", ["init", "--quiet", "--initial-branch=main"], { cwd, env });
	writeFileSync(join(cwd, ".gitignore"), "reports/\nnode_modules/\n");
	mkdirSync(join(cwd, "node_modules"));
	const node = (...args: string[]) => spawnSync(process.execPath, args, { cwd, env, encoding: "utf8" });
	const run = (action: string, scope = "verify") => {
		const module = pathToFileURL(resolve("tools/sensors/run.ts")).href;
		const steps = [[[process.execPath, "-e", action]]];
		return node(
			"--input-type=module",
			"-e",
			`import {run} from '${module}'; if(!await run('${scope}', ${JSON.stringify(steps)}))process.exitCode=1;`,
		);
	};
	return { cwd, node, run, status: () => node(resolve("tools/sensors/status.ts")) };
};

it("rejects old evidence when a test edits an input during the run", () => {
	const { run, status } = workspace();
	const result = run(`require('fs').writeFileSync('new.ts', 'export {}')`);
	expect(result.status).toBe(1);
	expect(status().stdout).toContain("verify: stale");
});

it("does not confuse focused success or changed tool installations with a full pass", () => {
	const { cwd, run, status } = workspace();
	expect(run("process.exit(0)", "test").status).toBe(0);
	expect(status().status).toBe(2);
	expect(run("process.exit(0)").status).toBe(0);
	expect(status().status).toBe(0);
	writeFileSync(join(cwd, "node_modules/tool.js"), "");
	expect(status().status).toBe(2);
});

// pnpm hard-links installed files from one store into every worktree. Another worktree's install
// adds links to the same files, which changes their ctime but not this worktree's tools.
it("keeps a full pass when another worktree links the same installed files", () => {
	const { cwd, run, status } = workspace();
	const tool = join(cwd, "node_modules/tool.js");
	writeFileSync(tool, "export {};");
	expect(run("process.exit(0)").status).toBe(0);
	const neighbour = mkdtempSync(join(tmpdir(), "ui-proof-neighbour-"));
	dirs.push(neighbour);
	linkSync(tool, join(neighbour, "tool.js"));
	expect(status().status).toBe(0);
	// Same size: only the new mtime shows the rewrite.
	writeFileSync(tool, "export{ };");
	expect(status().status).toBe(2);
});

it("reports failures even when a previous run passed", () => {
	const { run, status } = workspace();
	expect(run("process.exit(0)").status).toBe(0);
	expect(run('throw Error("focus lost")').status).toBe(1);
	const result = status();
	expect(result.status).toBe(1);
	expect(result.stdout).toContain("focus lost");
});

it("flags repeated failures and unexpected files during a scoped task", () => {
	const { cwd, run, status } = workspace();
	for (let i = 0; i < 3; i++) {
		expect(run("process.exit(1)", "test").status).toBe(1);
	}
	writeFileSync(join(cwd, "reports/sensors/scope.txt"), "src/**\n");
	const result = status();
	expect(result.stdout).toContain("Repeated failure");
	expect(result.stderr).toContain(".gitignore");
});

it("supersedes a failed focused check only with a newer full pass", () => {
	const { run, status } = workspace();
	expect(run("process.exit(1)", "test").status).toBe(1);
	expect(run("process.exit(0)").status).toBe(0);
	expect(status().status).toBe(0);
	expect(run("process.exit(1)", "check").status).toBe(1);
	expect(status().status).toBe(1);
});

it("widens the unit run for global inputs and removes ambiguity in browser selection", () => {
	expect(unit(["tests/setup.ts"])).toContain("run");
	expect(unit(["package.json", "tests/version.test.ts"])).not.toContain("related");
	expect(unit(["tests/version.test.ts"])).toContain("tests/version.test.ts");
	expect(unit(["src/components/forms/Field/Field.stories.tsx"])).toContain(
		"src/components/forms/Field/Field.test.tsx",
	);
	const harness = component("environment", "phone").flat(2);
	expect(harness).toContain("tests/environment.test.tsx");
	expect(harness).toContain("--project=phone");
	expect(() => component("missing")).toThrow("Expected one e2e spec");
});

it("pairs a changed component spec with its unit test and targets only that browser file", () => {
	const { cwd, node } = workspace();
	const stem = "src/components/actions/Action/Action";
	mkdirSync(join(cwd, "src/components/actions/Action"), { recursive: true });
	writeFileSync(join(cwd, `${stem}.spec.ts`), "");
	const plan = pathToFileURL(resolve("tools/sensors/plan.ts")).href;
	const script = `
		import { component, unit } from '${plan}';
		console.log(JSON.stringify([component('Action'), unit(['${stem}.spec.ts'])]));
	`;
	const select = () => node("--input-type=module", "-e", script);
	expect(select().stderr).toContain("Missing unit tests for Action");
	writeFileSync(join(cwd, `${stem}.test.tsx`), "");
	const result = select();
	expect(result.status).toBe(0);
	const selection: unknown = JSON.parse(result.stdout);
	expect(selection).toEqual([
		[
			expect.arrayContaining([["vitest", "run", `${stem}.test.tsx`]]),
			[["playwright", "test", `${stem}\\.spec\\.ts$`]],
		],
		expect.arrayContaining(["related", `${stem}.test.tsx`]),
	]);
	expect(result.stdout).not.toContain(`${stem}.spec.ts`);
});

it("runs only the browser specs of changed components and changed e2e specs before a push", () => {
	const { cwd, node } = workspace();
	const stem = "src/components/actions/Action/Action";
	mkdirSync(join(cwd, "src/components/actions/Action"), { recursive: true });
	mkdirSync(join(cwd, "e2e"));
	writeFileSync(join(cwd, `${stem}.spec.ts`), "");
	writeFileSync(join(cwd, "e2e/menu.spec.ts"), "");
	const plan = pathToFileURL(resolve("tools/sensors/plan.ts")).href;
	const pick = (paths: string[]): unknown => {
		const code = `import { changedSpecs } from '${plan}'; console.log(JSON.stringify(changedSpecs(${JSON.stringify(paths)}) ?? null));`;
		return JSON.parse(node("--input-type=module", "-e", code).stdout);
	};
	expect(
		pick(["src/tokens/index.ts", "src/components/forms/Gone/Gone.css", "src/components/actions/index.ts"]),
	).toBeNull();
	expect(pick([`${stem}.css`, `${stem}.tsx`, "e2e/menu.spec.ts", "e2e/fixture.ts"])).toEqual([
		"playwright",
		"test",
		"e2e/menu\\.spec\\.ts$",
		`${stem}\\.spec\\.ts$`,
	]);
});

it("checks each part of the evidence alone and every part by default", () => {
	const { cwd, node } = workspace();
	const evidence = resolve("tools/sensors/evidence.js");
	const summary = (full: boolean) => {
		writeFileSync(join(cwd, "reports/browser/summary.json"), JSON.stringify({ full, status: "passed", tests: 3 }));
	};
	mkdirSync(join(cwd, "reports/browser"), { recursive: true });
	summary(false);
	expect(node(evidence, "browser").stderr).toContain("Incomplete browser matrix");
	summary(true);
	expect(node(evidence, "browser").status).toBe(0);
	expect(node(evidence).stderr).toContain("reports/unit.json");
	expect(node(evidence, "package").stderr).toContain("Expected a single checked package");
	expect(node(evidence, "browser", "mystery").stderr).toContain("Unknown evidence part: mystery");
});

it("rejects unit evidence that passes only the harness tests", () => {
	const { cwd, node } = workspace();
	mkdirSync(join(cwd, "src/components/actions/Action"), { recursive: true });
	const path = "src/components/actions/Action/Action.test.tsx";
	writeFileSync(join(cwd, path), "");
	mkdirSync(join(cwd, "reports"));
	const harness = join(cwd, "tests/check.test.ts");
	mkdirSync(join(cwd, "tests"));
	writeFileSync(harness, "");
	const testResults = [{ name: harness, assertionResults: [{ status: "passed" }] }];
	const report = { success: true, numPassedTests: 1, numTotalTests: 1, testResults };
	writeFileSync(join(cwd, "reports/unit.json"), JSON.stringify(report));
	const result = node(resolve("tools/sensors/unit.js"));
	expect(result.status).toBe(1);
	expect(result.stderr).toContain(`${path}: expected tests were not collected`);
});

it("stops a push from a branch that no pull request may have, before the long checks", () => {
	const { cwd } = workspace();
	const git = (...args: string[]) =>
		execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...args], {
			cwd,
			encoding: "utf8",
			env: { PATH: process.env["PATH"], HOME: cwd },
		}).trim();
	git("commit", "--quiet", "--allow-empty", "-m", "chore: Initialize");
	const sha = git("rev-parse", "HEAD");
	writeFileSync(join(cwd, "left.ts"), "");
	const none = "0".repeat(40);
	const push = (name: string, commit = sha) =>
		spawnSync(process.execPath, [resolve("tools/sensors/push.ts")], {
			cwd,
			encoding: "utf8",
			env: { PATH: process.env["PATH"], HOME: cwd },
			input: `refs/heads/work ${commit} ${name} ${none}\n`,
		});
	expect(push("refs/heads/docs/guides").stderr).toContain("Use a short feat/, fix/, chore/ or hotfix/ branch");
	// These get as far as the next question, whether everything is committed.
	for (const name of ["refs/heads/fix/guides", "refs/heads/main", "refs/tags/v1.0.0"]) {
		expect(push(name).stderr).toContain("Push from a clean checkout");
	}
	expect(push("refs/heads/docs/guides", none).status).toBe(0);
});
