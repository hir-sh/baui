// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it, onTestFinished } from "vitest";

import { calls, cwd, env, git, repo } from "./ciFakes.ts";

const commit = (subject: string) => {
	git("commit", "-q", "--allow-empty", "-m", subject);
	return git("rev-parse", "HEAD");
};
const start = commit("chore: Start");
git("tag", "v1.0.0");
const breaking = commit("feat(menu)!: Replace the selection API");
const feature = commit("feat: Add charts for @types/node users (@alice) and @pkg_name");
const focus = commit("fix(menu): Restore focus");
git("tag", "vnext");
const ci = commit("ci: Run checks on @main");
const odd = commit("Merge `main` </details> *now*");

const releases = `${repo}/releases`;
// Field names from GitHub, kept out of identifiers.
const [mergedAt, htmlUrl] = ["merged_at", "html_url"];
const merged = "2026-12-15T00:00:00Z";
const pulls = (sha: string) => `${repo}/commits/${sha}/pulls`;
const release = (sha: string, version: string, responses: object = {}, path = env.PATH) =>
	spawnSync(process.execPath, [resolve("tools/ci/release.js")], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			PATH: path,
			GITHUB_SERVER_URL: "https://github.com",
			GITHUB_SHA: sha,
			INTEGRITY: "sha512-abc",
			PACKAGE: "@owner/baui",
			RUNNER_TEMP: cwd,
			VERSION: version,
			RESPONSES: JSON.stringify({
				[pulls(start)]: [],
				[pulls(breaking)]: [{ number: 12, [mergedAt]: merged }],
				[pulls(feature)]: [
					{ number: 13, [mergedAt]: null },
					{ number: 14, [mergedAt]: merged },
				],
				[pulls(ci)]: [{ number: 15, [mergedAt]: merged }],
				[pulls(odd)]: [],
				[releases]: { [htmlUrl]: "https://github.com/owner/baui/releases/tag/v2.0.0" },
				...responses,
			}),
		},
	});
const created = () => calls().filter((call) => call[1] === releases);
const body = (version: string) => readFileSync(join(cwd, `release-notes-v${version}.md`), "utf8");

it("tags the published commit and groups the notes since the last release like the version bump", () => {
	expect(release(odd, "2.0.0").status).toBe(0);
	expect(created()).toEqual([
		expect.arrayContaining([
			"tag_name=v2.0.0",
			`target_commitish=${odd}`,
			"name=v2.0.0",
			`body=@${join(cwd, "release-notes-v2.0.0.md")}`,
			"make_latest=true",
		]),
	]);
	// Lookups that fail leave the commit as the link. Subjects show literally and mention nobody.
	expect(body("2.0.0")).toBe(
		[
			"## Breaking changes\n\nEach linked pull request explains the migration.\n\n- **menu:** Replace the selection API (#12)",
			"## Features\n\n- Add charts for `@types/node` users (`@alice`) and `@pkg_name` (#14)",
			`## Fixes\n\n- **menu:** Restore focus (${focus.slice(0, 7)})`,
			`<details><summary>Internal changes (2)</summary>\n\n- ci: Run checks on \`@main\` (#15)\n- Merge \\\`main\\\` \\</details\\> \\*now\\* (${odd.slice(0, 7)})\n\n</details>`,
			`Install \`@owner/baui@2.0.0\` from GitHub Packages. Built from ${odd}, tarball integrity \`sha512-abc\`.`,
			"**All changes:** https://github.com/owner/baui/compare/v1.0.0...v2.0.0",
		].join("\n\n"),
	);
});

it("releases an existing tag from the root, leaves Latest to newer tags and says when users get no changes", () => {
	git("tag", "v2.0.0", odd);
	onTestFinished(() => {
		git("tag", "-d", "v2.0.0");
	});
	expect(release(start, "1.0.0").status).toBe(0);
	expect(calls()).toContainEqual(["api", `${releases}/tags/v1.0.0`]);
	expect(created()).toEqual([expect.arrayContaining(["make_latest=false"])]);
	expect(body("1.0.0")).toBe(
		[
			"First release.",
			"No changes for package users.",
			`<details><summary>Internal changes (1)</summary>\n\n- chore: Start (${start.slice(0, 7)})\n\n</details>`,
			`Install \`@owner/baui@1.0.0\` from GitHub Packages. Built from ${start}, tarball integrity \`sha512-abc\`.`,
			"**All changes:** https://github.com/owner/baui/commits/v1.0.0",
		].join("\n\n"),
	);
});

it("keeps an existing release, stops at a tag on another commit and needs the publish outputs", () => {
	const again = release(start, "1.0.0", { [`${releases}/tags/v1.0.0`]: { id: 1 } });
	expect(again.stdout).toBe("v1.0.0 is already released\n");
	expect(created()).toEqual([]);

	const moved = release(focus, "1.0.0");
	expect(moved.status).toBe(1);
	expect(moved.stderr).toContain(`v1.0.0 already points to ${start}, not ${focus}`);
	expect(created()).toEqual([]);

	expect(release(focus, "1.0").stderr).toContain("Set PACKAGE, VERSION, INTEGRITY and GITHUB_SHA");

	// Any other lookup error stops the job, so a rerun never creates a second release.
	mkdirSync(join(cwd, "down"), { recursive: true });
	writeFileSync(join(cwd, "down/gh"), "#!/bin/sh\necho 'gh: Server Error (HTTP 500)' >&2\nexit 1\n", { mode: 0o755 });
	const down = release(start, "1.0.0", {}, `${join(cwd, "down")}:${env.PATH}`);
	expect(down.stderr).toContain("Cannot look up the release v1.0.0: gh: Server Error (HTTP 500)");
	expect(down.status).toBe(1);
});
