import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { afterAll, beforeEach } from "vitest";

// Each test file gets its own folder with fake CI tools. Every call to gh is logged.
export const cwd = mkdtempSync(join(tmpdir(), "ci-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

// A fake gh answers `gh api <path>` from RESPONSES, or fails like a missing resource, `gh issue list`
// from ISSUES and `gh pr view` with a title, or with the next of LIVE_HEADS. It logs every call.
writeFileSync(
	join(cwd, "gh"),
	`#!${process.execPath}
const { appendFileSync, readFileSync } = require("node:fs");
const args = process.argv.slice(2);
appendFileSync("calls.log", JSON.stringify(args) + "\\n");
const response = JSON.parse(process.env.RESPONSES ?? "{}")[args[1]];
if (args[0] === "api" && response === undefined) {
	process.stderr.write("gh: Not Found (HTTP 404)\\n");
	process.exit(1);
}
if (args[0] === "api") process.stdout.write(JSON.stringify(response));
if (args[0] === "issue" && args[1] === "list") process.stdout.write(process.env.ISSUES);
if (args[0] === "pr" && args[1] === "view" && !args.includes("headRefOid")) process.stdout.write("# Fix the menu");
if (args.includes("headRefOid")) {
	const heads = JSON.parse(process.env.LIVE_HEADS);
	const asked = readFileSync("calls.log", "utf8").split("\\n").filter((line) => line.includes("headRefOid")).length;
	process.stdout.write(heads[Math.min(asked, heads.length) - 1]);
}
`,
	{ mode: 0o755 },
);
export const env = { PATH: `${cwd}:/usr/bin:/bin`, HOME: cwd, GITHUB_REPOSITORY: "owner/baui" };
export const git = (...args: string[]) =>
	execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...args], {
		cwd,
		env,
		encoding: "utf8",
	}).trim();
git("init", "-q");

export const calls = () =>
	readFileSync(join(cwd, "calls.log"), "utf8")
		.split("\n")
		.filter(Boolean)
		.map((line) => {
			const call: unknown = JSON.parse(line);
			return Array.isArray(call) ? call.map(String) : [];
		});
beforeEach(() => {
	writeFileSync(join(cwd, "calls.log"), "");
});

export const repo = "repos/owner/baui";
// Field names from GitHub and the Claude CLI, kept out of identifiers.
export const [structuredOutput, isError, commitId] = ["structured_output", "is_error", "commit_id"];
