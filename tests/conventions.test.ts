// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, expect, it } from "vitest";

const dir = mkdtempSync(join(tmpdir(), "ui-history-"));
afterAll(() => {
	rmSync(dir, { recursive: true, force: true });
});

const git = (...args: string[]) =>
	execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...args], {
		cwd: dir,
		env: { PATH: process.env["PATH"], HOME: dir },
		input: "",
		encoding: "utf8",
	}).trim();

git("init", "--bare", "--initial-branch=main");
const tree = git("mktree");
const base = git("commit-tree", tree, "-m", "chore: Initialize");

const check = (messages: string[], overrides: Record<string, string> = {}) => {
	const head = messages.reduce((parent, message) => git("commit-tree", tree, "-p", parent, "-m", message), base);
	return spawnSync(process.execPath, ["tools/conventions.js"], {
		encoding: "utf8",
		env: {
			PATH: process.env["PATH"],
			GIT_DIR: dir,
			BASE_SHA: base,
			HEAD_SHA: head,
			PR_BASE: "main",
			PR_BRANCH: "fix/menu",
			PR_TITLE: "fix(menu): Restore focus",
			...overrides,
		},
	});
};

it("checks all commits even with a valid last commit and PR title", () => {
	const result = check(["Bad subject", "fix: Restore focus"]);
	expect(result.status).toBe(1);
	expect(result.stderr).toContain("type-empty");
});

it("accepts a scoped breaking change with migration notes", () => {
	const title = "feat(menu)!: Replace selection";
	const result = check([`${title}\n\nBREAKING-CHANGE: Use value instead`], { PR_TITLE: title });
	expect(result.stderr).toBe("");
	expect(result.status).toBe(0);
});

it.each([
	[{ PR_TITLE: "Quick fix" }, "PR title"],
	[{ PR_BASE: "develop" }, "Target main"],
	[{ PR_BRANCH: "release/v1" }, "short feat/"],
	[{ PR_TITLE: "feat: Replace selection" }, "breaking change marker"],
] as const)("rejects invalid PR metadata %j", (overrides, reason) => {
	const result = check(["feat!: Replace selection"], overrides);
	expect(result.status).toBe(1);
	expect(result.stderr).toContain(reason);
});

it("checks the whole history when a force-push removed the previous tip", () => {
	const head = git("commit-tree", tree, "-p", git("commit-tree", tree, "-m", "Bad root"), "-m", "fix: Restore focus");
	const result = spawnSync(process.execPath, ["tools/conventions.js"], {
		encoding: "utf8",
		env: { PATH: process.env["PATH"], GIT_DIR: dir, BASE_SHA: "1".repeat(40), HEAD_SHA: head },
	});
	expect(result.status).toBe(1);
	expect(result.stderr).toContain("type-empty");
});
