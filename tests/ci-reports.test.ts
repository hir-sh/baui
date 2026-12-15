// @vitest-environment node
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it } from "vitest";

import { calls, cwd, env, git } from "./ciFakes.ts";

const sha = git("commit-tree", git("mktree"), "-m", "fix: Restore focus");
const report = (issues: object[], ...args: string[]) =>
	spawnSync(process.execPath, [resolve("tools/ci/report.js"), ...args], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			GITHUB_EVENT_NAME: "push",
			GITHUB_RUN_ID: "9",
			GITHUB_SERVER_URL: "https://github.com",
			GITHUB_SHA: sha,
			ISSUES: JSON.stringify(issues),
		},
	});
const actions = () => calls().map(([area, action, ...rest]) => [area, action, rest.includes("--title") || rest[0]]);

it("opens one failure issue, updates it on repeated failures and closes it on the next pass", () => {
	expect(report([], "failed").status).toBe(0);
	expect(actions()).toContainEqual(["issue", "create", true]);
	expect(calls().flat().join(" ")).toContain("https://github.com/owner/baui/actions/runs/9");

	writeFileSync(join(cwd, "calls.log"), "");
	expect(report([{ number: 4 }], "failed").status).toBe(0);
	expect(actions()).toEqual(
		expect.arrayContaining([
			["issue", "edit", "4"],
			["issue", "comment", "4"],
		]),
	);
	expect(actions()).not.toContainEqual(["issue", "create", true]);

	writeFileSync(join(cwd, "calls.log"), "");
	expect(report([{ number: 4 }], "passed").status).toBe(0);
	expect(actions()).toContainEqual(["issue", "close", "4"]);

	writeFileSync(join(cwd, "calls.log"), "");
	expect(report([], "passed").status).toBe(0);
	expect(actions()).toEqual([["issue", "list", "--label"]]);
});

it("keeps one health issue current and rejects unknown or missing input", () => {
	writeFileSync(join(cwd, "health.json"), '{"outdated":{"react":"20.0.0"}}');
	expect(report([], "health", "health.json").status).toBe(0);
	expect(calls().flat().join(" ")).toContain('"react":"20.0.0"');
	expect(report([], "health", "missing.json").stderr).toContain("Missing missing.json");
	expect(report([], "other").stderr).toContain("Use failed, passed or health");
});
