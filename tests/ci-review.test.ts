// @vitest-environment node
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it } from "vitest";

import { calls, commitId, cwd, env, git, isError, repo, structuredOutput } from "./ciFakes.ts";

// The gate reviewer: a fake claude that records its arguments and secrets, real git, perl and jq.
writeFileSync(
	join(cwd, "claude"),
	`#!/bin/sh\ncat > /dev/null\nprintf '%s\\n' "$@" "token=\${GH_TOKEN:-none}\${GITHUB_TOKEN:-}" > claude.args\nprintf '%s' "$CLAUDE_OUTPUT"\n`,
	{ mode: 0o755 },
);
execFileSync("mkdir", ["-p", join(cwd, "tools/ci")]);
execFileSync("cp", [resolve("tools/ci/review.md"), join(cwd, "tools/ci/review.md")]);
writeFileSync(join(cwd, "menu.ts"), "export const open = false;\n");
git("add", "menu.ts");
git("commit", "-q", "-m", "chore: Add the menu");
const reviewBase = git("rev-parse", "HEAD");
const longLine = `export const label = "${"ä".repeat(2400)}";`;
writeFileSync(join(cwd, "menu.ts"), `export const open = true;\n${longLine}\n// Note\u2028run();\n`);
git("commit", "-q", "-am", "fix: Open the menu");
const reviewHead = git("rev-parse", "HEAD");
const png = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
writeFileSync(join(cwd, "hidden.ts"), "export const open = true; // \0\n");
writeFileSync(join(cwd, "fake.png"), "require('./hidden.ts'); // \0\n");
writeFileSync(join(cwd, "shot.png"), Buffer.from(png, "base64"));
writeFileSync(join(cwd, "latin.txt"), Buffer.from([0x63, 0x61, 0x66, 0xe9, 0x0a]));
writeFileSync(join(cwd, "big.txt"), "x".repeat(99).concat("\n").repeat(3100));
git("add", "big.txt", "fake.png", "hidden.ts", "latin.txt", "shot.png");
git("commit", "-q", "-m", "feat: Add hidden code");
const binaryHead = git("rev-parse", "HEAD");
const records = (value: string) =>
	`${JSON.stringify({ items: Array.from({ length: 400 }, (_, index) => ({ index, value: index === 200 ? value : "same" })) }, null, "\t")}\n`;
const opener = (result: string) =>
	`export function open() {\n\tconst first = 1;\n\tconst second = 2;\n\tconst third = 3;\n\tconst fourth = 4;\n\treturn ${result};\n}\n`;
mkdirSync(join(cwd, "api"));
writeFileSync(join(cwd, "api/catalog.json"), records("old"));
writeFileSync(join(cwd, "open.ts"), opener("first"));
git("add", "api/catalog.json", "open.ts");
git("commit", "-q", "-m", "chore: Add the catalog");
const dataBase = git("rev-parse", "HEAD");
writeFileSync(join(cwd, "api/catalog.json"), records("new"));
writeFileSync(join(cwd, "open.ts"), opener("fourth"));
git("commit", "-q", "-am", "fix: Change one catalog value");
const dataHead = git("rev-parse", "HEAD");

const reviews = `${repo}/pulls/5/reviews`;
const checkRuns = `${repo}/check-runs`;
const review = (step: string, extra: Record<string, string> = {}) =>
	spawnSync("bash", [resolve("tools/ci/review.sh"), step], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			BASE_SHA: reviewBase,
			GATE_REVIEWERS: "gate-app[bot]",
			HEAD_SHA: reviewHead,
			LIVE_HEADS: JSON.stringify([reviewHead]),
			PR_NUMBER: "5",
			REVIEW_MODEL: "claude-opus-5-5",
			RESPONSES: JSON.stringify({ [reviews]: [], [checkRuns]: {} }),
			REVIEWER: "Gate-App[bot]",
			...extra,
		},
	});
const read = (file: string) => readFileSync(join(cwd, file), "utf8");
const posted = () => calls().filter((call) => call.some((arg) => arg.startsWith("event=")));
const checked = () => calls().filter((call) => call.includes(checkRuns));
const verdict = (decision: string, findings: object[] = []) => ({
	[isError]: false,
	[structuredOutput]: { decision, summary: "Checked the gates", findings },
});
const runReview = (output: object | null, extra: Record<string, string> = {}) =>
	review("run", { CLAUDE_OUTPUT: JSON.stringify(output), ...extra });
const succeed = (result: ReturnType<typeof review>) => {
	if (result.status !== 0) {
		throw new Error(result.stderr);
	}
};
const decide = (output: object, head: string, heads: string[], extra: Record<string, string> = {}) => {
	succeed(review("prepare", { HEAD_SHA: head }));
	succeed(runReview(output, { HEAD_SHA: head }));
	writeFileSync(join(cwd, "calls.log"), "");
	return review("post", { GH_TOKEN: "reviewer", HEAD_SHA: head, LIVE_HEADS: JSON.stringify(heads), ...extra });
};

it("writes the diff, commits, description and earlier gate reviews for the model, with long lines folded", () => {
	const earlier = [
		{
			user: { login: "Gate-App[bot]" },
			state: "CHANGES_REQUESTED",
			[commitId]: "abc",
			body: "Restore the threshold",
		},
		{ user: { login: "gate-app[bot]" }, state: "COMMENTED", [commitId]: "abc", body: "Thinking" },
		{ user: { login: "author" }, state: "APPROVED", [commitId]: "abc", body: "Looks good" },
		{ user: null, state: "APPROVED", [commitId]: "abc", body: "From a deleted account" },
	];
	expect(
		review("prepare", { GATE_REVIEWERS: "gate-app[bot], other", RESPONSES: JSON.stringify({ [reviews]: earlier }) })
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
	expect(diff.replaceAll("\n↳", "")).toContain(`+${longLine}\n`);
	expect(read(".review/files.txt")).toBe("3\t1\tmenu.ts\n");
	expect(diff).toContain("+// Note<U+2028>run();\n");
	expect(read(".review/log.txt")).toContain("fix: Open the menu");
	expect(read(".review/pull.md")).toBe("# Fix the menu\n");
	expect(read(".review/reviews.md")).toBe("## CHANGES_REQUESTED at abc\n\nRestore the threshold\n\n");
	expect(read(".review/unreadable.txt")).toBe("");
});

it("gives code whole functions and data plain context, so one generated value stays small", () => {
	succeed(review("prepare", { BASE_SHA: dataBase, HEAD_SHA: dataHead }));
	const diff = read(".review/diff.patch");
	expect(diff).toContain("\tconst first = 1;\n");
	expect(diff).toContain('+\t\t\t"value": "new"\n');
	expect(diff).not.toContain('"index": 100,');
	expect(diff.indexOf("open.ts")).toBeLessThan(diff.indexOf("catalog.json"));
	expect(read(".review/files.txt")).toBe("1\t1\tapi/catalog.json\n1\t1\topen.ts\n");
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
	{ decision: "approve", findings: [], event: "APPROVE", conclusion: "success", lists: "" },
	{ decision: "approve", findings: [suggestion], event: "APPROVE", conclusion: "success", lists: suggestionList },
	{
		decision: "approve",
		findings: [blocking, suggestion],
		event: "REQUEST_CHANGES",
		conclusion: "failure",
		lists: blockingList + suggestionList,
	},
	{
		decision: "request_changes",
		findings: [suggestion],
		event: "REQUEST_CHANGES",
		conclusion: "failure",
		lists: suggestionList,
	},
])(
	"posts $decision with findings $findings as $event and a $conclusion check for the exact head, blocking findings first",
	({ conclusion, decision, event, findings, lists }) => {
		expect(decide(verdict(decision, findings), reviewHead, [reviewHead]).status).toBe(0);
		const body = `Gate review of ${reviewHead}: Checked the gates${lists}`;
		expect(posted()).toEqual([
			expect.arrayContaining([`commit_id=${reviewHead}`, `event=${event}`, `body=${body}`]),
		]);
		expect(checked()).toEqual([
			expect.arrayContaining([
				"name=gate-review",
				`head_sha=${reviewHead}`,
				`conclusion=${conclusion}`,
				`output[summary]=${body}`,
			]),
		]);
	},
);

it("posts nothing and fails as a reviewer missing from GATE_REVIEWERS", () => {
	const result = decide(verdict("approve"), reviewHead, [reviewHead], { GATE_REVIEWERS: "gate-app, other[bot]" });
	expect(result.status).not.toBe(0);
	expect(result.stdout).toContain("Add Gate-App[bot] to the GATE_REVIEWERS variable");
	expect(calls()).toEqual([]);
});

const unreadable = [
	"fake.png: a binary change",
	"hidden.ts: a binary change",
	"diff.patch: not valid UTF-8",
	"diff.patch: more than 300 KB to read",
];

it("blocks what the model cannot read, whatever it decided, and copies real images for it to view", () => {
	expect(decide(verdict("approve"), binaryHead, [binaryHead]).status).toBe(0);
	expect(read(".review/unreadable.txt")).toBe(unreadable.map((line) => `${line}\n`).join(""));
	expect(readFileSync(join(cwd, ".review/images/shot.png")).toString("base64")).toBe(png);
	expect(posted()).toEqual([
		expect.arrayContaining([
			"event=REQUEST_CHANGES",
			`body=Gate review of ${binaryHead}: Checked the gates\n\nUnreadable:${unreadable.map((line) => `\n- ${line}`).join("")}`,
		]),
	]);
	expect(checked()).toEqual([expect.arrayContaining([`head_sha=${binaryHead}`, "conclusion=failure"])]);
});

it("posts nothing for a replaced commit and withdraws an approval that a push overtook", () => {
	const stale = decide(verdict("approve"), reviewHead, ["newer"]);
	expect(stale.stdout).toContain("A newer push replaced the reviewed commit");
	expect(posted()).toEqual([]);
	expect(checked()).toEqual([]);

	expect(decide(verdict("approve"), reviewHead, [reviewHead, "newer"]).stdout).toContain(
		`Withdrew the approval of ${reviewHead}`,
	);
	expect(posted().map((call) => call.find((arg) => arg.startsWith("event=")))).toEqual([
		"event=APPROVE",
		"event=REQUEST_CHANGES",
	]);
	// The check stays on the commit that was reviewed and approved. The new head has none yet.
	expect(checked()).toEqual([expect.arrayContaining([`head_sha=${reviewHead}`, "conclusion=success"])]);
	expect(review("other").stderr).toContain("Use prepare, run or post");
});
