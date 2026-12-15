// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterAll, beforeEach, expect, it } from "vitest";

const cwd = mkdtempSync(join(tmpdir(), "ci-reports-"));
afterAll(() => {
	rmSync(cwd, { recursive: true, force: true });
});

// A fake gh answers `gh api <path>` from RESPONSES, `gh issue list` from ISSUES and `gh pr view`
// with the live head or a title. It logs every call.
writeFileSync(
	join(cwd, "gh"),
	`#!${process.execPath}
const { appendFileSync } = require("node:fs");
const args = process.argv.slice(2);
appendFileSync("calls.log", JSON.stringify(args) + "\\n");
if (args[0] === "api") process.stdout.write(JSON.stringify(JSON.parse(process.env.RESPONSES)[args[1]]));
if (args[0] === "issue" && args[1] === "list") process.stdout.write(process.env.ISSUES);
if (args[0] === "pr" && args[1] === "view") process.stdout.write(args.includes("headRefOid") ? process.env.LIVE_HEAD : "# Fix the menu");
`,
	{ mode: 0o755 },
);
const env = { PATH: `${cwd}:/usr/bin:/bin`, HOME: cwd, GITHUB_REPOSITORY: "owner/baui" };
const git = (...args: string[]) =>
	execFileSync("git", ["-c", "user.name=Test", "-c", "user.email=test@example.org", ...args], {
		cwd,
		env,
		encoding: "utf8",
	}).trim();
git("init", "-q");
const tree = git("mktree");
const sha = git("commit-tree", tree, "-m", "fix: Restore focus");

const calls = () =>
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

const repo = "repos/owner/baui";
// GitHub's field names, kept out of identifiers.
const [structuredOutput, isError] = ["structured_output", "is_error"];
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

// The gate reviewer: a fake claude that records its arguments and secrets, real git and jq.
writeFileSync(
	join(cwd, "claude"),
	`#!/bin/sh\ncat > /dev/null\nprintf '%s\\n' "$@" "token=\${GH_TOKEN:-none}" > claude.args\nprintf '%s' "$CLAUDE_OUTPUT"\n`,
	{ mode: 0o755 },
);
execFileSync("mkdir", ["-p", join(cwd, "tools/ci")]);
execFileSync("cp", [resolve("tools/ci/review.md"), join(cwd, "tools/ci/review.md")]);
writeFileSync(join(cwd, "menu.ts"), "export const open = false;\n");
git("add", "menu.ts");
git("commit", "-q", "-m", "chore: Add the menu");
const reviewBase = git("rev-parse", "HEAD");
writeFileSync(join(cwd, "menu.ts"), "export const open = true;\n");
git("commit", "-q", "-am", "fix: Open the menu");
const reviewHead = git("rev-parse", "HEAD");

const review = (step: string, extra: Record<string, string> = {}) =>
	spawnSync("bash", [resolve("tools/ci/review.sh"), step], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			BASE_SHA: reviewBase,
			HEAD_SHA: reviewHead,
			LIVE_HEAD: reviewHead,
			PR_NUMBER: "5",
			REVIEW_MODEL: "claude-opus-5-5",
			RESPONSES: JSON.stringify({ [`${repo}/pulls/5/reviews`]: {} }),
			...extra,
		},
	});
const read = (file: string) => readFileSync(join(cwd, file), "utf8");
const posted = () => calls().filter(([area, path]) => area === "api" && path === `${repo}/pulls/5/reviews`);
const verdict = (decision: string, findings: object[] = []) => ({
	[structuredOutput]: { decision, summary: "Checked the gates", findings },
});
const runReview = (output: object | null) => review("run", { CLAUDE_OUTPUT: JSON.stringify(output) });

it("writes only the diff, commits and description for the model to read", () => {
	expect(review("prepare").status).toBe(0);
	expect(read(".review/diff.patch")).toContain("+export const open = true;");
	expect(read(".review/stat.txt")).toContain("menu.ts");
	expect(read(".review/log.txt")).toContain("fix: Open the menu");
	expect(read(".review/pull.md")).toBe("# Fix the menu");
	expect(
		execFileSync("ls", [join(cwd, ".review")], { encoding: "utf8" })
			.split("\n")
			.filter(Boolean),
	).toEqual(["diff.patch", "log.txt", "pull.md", "stat.txt"]);
});

it("runs the model with read-only tools, no GitHub token and the prompt from main", () => {
	expect(runReview(verdict("approve")).status).toBe(0);
	const args = read("claude.args").split("\n");
	expect(args).toEqual(
		expect.arrayContaining(["--restricted", "--strict-mcp-config", "--tools", "Read", "Grep", "Glob"]),
	);
	expect(args).not.toContain("Bash");
	expect(args).toContain("token=none");
	expect(JSON.parse(read(".review/verdict.json"))).toEqual(verdict("approve")[structuredOutput]);
});

it.each([null, { [isError]: true, result: "Failed to authenticate" }, verdict("merge")])(
	"keeps no verdict from malformed output %j",
	(output) => {
		expect(runReview(output).status).not.toBe(0);
		expect(read(".review/verdict.json")).toBe("");
	},
);

const blocking = { file: "vitest.config.ts", line: 27, severity: "blocking", problem: "Lowers the coverage threshold" };
const suggestion = { file: "tools/ci/report.js", line: 9, severity: "suggestion", problem: "Name the run link" };
const blockingList = "\n\nBlocking:\n- `vitest.config.ts:27`: Lowers the coverage threshold";
const suggestionList = "\n\nSuggestions:\n- `tools/ci/report.js:9`: Name the run link";

it.each([
	["approve", [], "APPROVE", ""],
	["approve", [suggestion], "APPROVE", suggestionList],
	["approve", [blocking, suggestion], "REQUEST_CHANGES", blockingList + suggestionList],
	["request_changes", [suggestion], "REQUEST_CHANGES", suggestionList],
])(
	"posts %s with findings %j as %s for the exact head, blocking findings first",
	(decision, findings, event, lists) => {
		runReview(verdict(decision, findings));
		expect(review("post", { GH_TOKEN: "reviewer" }).status).toBe(0);
		expect(posted()).toHaveLength(1);
		expect(posted()[0]).toEqual(
			expect.arrayContaining([
				`commit_id=${reviewHead}`,
				`event=${event}`,
				`body=Gate review of ${reviewHead}: Checked the gates${lists}`,
			]),
		);
	},
);

it("posts nothing once a newer push replaced the reviewed commit, and rejects unknown steps", () => {
	runReview(verdict("approve"));
	const result = review("post", { GH_TOKEN: "reviewer", LIVE_HEAD: "newer" });
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("A newer push replaced the reviewed commit");
	expect(posted()).toEqual([]);
	expect(review("other").stderr).toContain("Use prepare, run or post");
});
