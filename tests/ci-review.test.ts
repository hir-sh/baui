// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it } from "vitest";

import { calls, commitId, cwd, env, git, isError, repo, structuredOutput } from "./ciFakes.ts";

// The gate reviewer: a fake claude that records its arguments and secrets, real git, perl and jq.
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
const longLine = `export const label = "${"ä".repeat(2400)}";`;
writeFileSync(join(cwd, "menu.ts"), `export const open = true;\n${longLine}\n`);
git("commit", "-q", "-am", "fix: Open the menu");
const reviewHead = git("rev-parse", "HEAD");
writeFileSync(join(cwd, "hidden.ts"), "export const open = true; // \0\n");
writeFileSync(join(cwd, "shot.png"), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 1]));
git("add", "hidden.ts", "shot.png");
git("commit", "-q", "-m", "feat: Add hidden code");
const binaryHead = git("rev-parse", "HEAD");

const reviews = `${repo}/pulls/5/reviews`;
const review = (step: string, extra: Record<string, string> = {}) =>
	spawnSync("bash", [resolve("tools/ci/review.sh"), step], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			BASE_SHA: reviewBase,
			HEAD_SHA: reviewHead,
			LIVE_HEADS: JSON.stringify([reviewHead]),
			PR_NUMBER: "5",
			REVIEW_MODEL: "claude-opus-5-5",
			RESPONSES: JSON.stringify({ [reviews]: [] }),
			...extra,
		},
	});
const read = (file: string) => readFileSync(join(cwd, file), "utf8");
const posted = () => calls().filter((call) => call.some((arg) => arg.startsWith("event=")));
const verdict = (decision: string, findings: object[] = []) => ({
	[isError]: false,
	[structuredOutput]: { decision, summary: "Checked the gates", findings },
});
const runReview = (output: object | null, extra: Record<string, string> = {}) =>
	review("run", { CLAUDE_OUTPUT: JSON.stringify(output), ...extra });
const decide = (output: object, head: string, heads: string[]) => {
	review("prepare", { HEAD_SHA: head });
	runReview(output);
	writeFileSync(join(cwd, "calls.log"), "");
	return review("post", { GH_TOKEN: "reviewer", HEAD_SHA: head, LIVE_HEADS: JSON.stringify(heads) });
};

it("writes the diff, commits, description and earlier gate reviews for the model, with long lines folded", () => {
	const earlier = [
		{ user: { login: "Gate-Bot" }, state: "CHANGES_REQUESTED", [commitId]: "abc", body: "Restore the threshold" },
		{ user: { login: "gate-bot" }, state: "COMMENTED", [commitId]: "abc", body: "Thinking" },
		{ user: { login: "author" }, state: "APPROVED", [commitId]: "abc", body: "Looks good" },
	];
	expect(
		review("prepare", { GATE_REVIEWERS: "gate-bot, other", RESPONSES: JSON.stringify({ [reviews]: earlier }) })
			.status,
	).toBe(0);
	expect(
		execFileSync("ls", [join(cwd, ".review")], { encoding: "utf8" })
			.split("\n")
			.filter(Boolean),
	).toEqual(["diff.patch", "files.txt", "log.txt", "pull.md", "reviews.md", "unreadable.txt"]);
	const diff = read(".review/diff.patch");
	expect(diff).toMatch(/^.{1000}$/mu);
	expect(diff).not.toMatch(/^.{1001}/mu);
	expect(diff.replaceAll("\n+↳", "")).toContain(`+${longLine}\n`);
	expect(read(".review/files.txt")).toBe("2\t1\tmenu.ts\n");
	expect(read(".review/log.txt")).toContain("fix: Open the menu");
	expect(read(".review/pull.md")).toBe("# Fix the menu");
	expect(read(".review/reviews.md")).toBe("## CHANGES_REQUESTED at abc\n\nRestore the threshold\n\n");
	expect(read(".review/unreadable.txt")).toBe("");
});

it("runs the model with read-only tools, no customizations, no GitHub token and the prompt from main", () => {
	expect(runReview(verdict("approve"), { GH_TOKEN: "secret", GITHUB_TOKEN: "secret" }).status).toBe(0);
	const args = read("claude.args").split("\n");
	expect(args).toEqual(
		expect.arrayContaining([
			"--safe-mode",
			"--restricted",
			"--strict-mcp-config",
			"--tools",
			"Read",
			"Grep",
			"Glob",
		]),
	);
	expect(args).not.toContain("Bash");
	expect(args).toContain("token=none");
	expect(JSON.parse(read(".review/verdict.json"))).toEqual(verdict("approve")[structuredOutput]);
});

it.each([null, { ...verdict("approve"), [isError]: true }, verdict("merge")])(
	"keeps no verdict from failed or malformed output %j",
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
		expect(decide(verdict(decision, findings), reviewHead, [reviewHead]).status).toBe(0);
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

it("requests changes for binaries other than images, media and fonts, whatever the model decided", () => {
	expect(decide(verdict("approve"), binaryHead, [binaryHead]).status).toBe(0);
	expect(read(".review/unreadable.txt")).toBe("hidden.ts: a binary change\n");
	expect(posted()).toEqual([
		expect.arrayContaining([
			"event=REQUEST_CHANGES",
			`body=Gate review of ${binaryHead}: Checked the gates\n\nUnreadable:\n- hidden.ts: a binary change`,
		]),
	]);
});

it("posts nothing for a replaced commit and withdraws an approval that a push overtook", () => {
	const stale = decide(verdict("approve"), reviewHead, ["newer"]);
	expect(stale.stdout).toContain("A newer push replaced the reviewed commit");
	expect(posted()).toEqual([]);

	expect(decide(verdict("approve"), reviewHead, [reviewHead, "newer"]).stdout).toContain(
		`Withdrew the approval of ${reviewHead}`,
	);
	expect(posted().map((call) => call.find((arg) => arg.startsWith("event=")))).toEqual([
		"event=APPROVE",
		"event=REQUEST_CHANGES",
	]);
	expect(review("other").stderr).toContain("Use prepare, run or post");
});
