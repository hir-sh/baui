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

// A fake gh answers `gh api <path>` from RESPONSES and `gh issue list` from ISSUES, and logs every call.
writeFileSync(
	join(cwd, "gh"),
	`#!${process.execPath}
const { appendFileSync } = require("node:fs");
const args = process.argv.slice(2);
appendFileSync("calls.log", JSON.stringify(args) + "\\n");
if (args[0] === "api") process.stdout.write(JSON.stringify(JSON.parse(process.env.RESPONSES)[args[1]]));
if (args[0] === "issue" && args[1] === "list") process.stdout.write(process.env.ISSUES);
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
const [mergedAt, workflowRuns, structuredOutput, isError] = [
	"merged_at",
	"workflow_runs",
	"structured_output",
	"is_error",
];
const verified = (change: { tree?: string; merged?: boolean; run?: string; job?: string } = {}) => {
	const responses = {
		[`${repo}/commits/${sha}/pulls`]: [
			{
				[mergedAt]: change.merged === false ? null : "2026-12-15T09:21:00Z",
				base: { ref: "main" },
				head: { sha: "head" },
			},
		],
		[`${repo}/git/commits/head`]: { tree: { sha: change.tree ?? tree } },
		[`${repo}/actions/workflows/quality.yml/runs?event=pull_request&head_sha=head`]: {
			[workflowRuns]: [
				{ id: 7, conclusion: change.run ?? "success" },
				{ id: 6, conclusion: "success" },
			],
		},
		[`${repo}/actions/runs/7/jobs`]: { jobs: [{ name: "verify", conclusion: change.job ?? "success" }] },
	};
	writeFileSync(join(cwd, "output"), "");
	const result = spawnSync(process.execPath, [resolve("tools/ci/verified.js")], {
		cwd,
		encoding: "utf8",
		env: { ...env, GITHUB_OUTPUT: join(cwd, "output"), GITHUB_SHA: sha, RESPONSES: JSON.stringify(responses) },
	});
	expect(result.status).toBe(0);
	return readFileSync(join(cwd, "output"), "utf8");
};

it("reuses only the latest passing verification of the exact tree that main now holds", () => {
	expect(verified()).toBe("verified=true\n");
	expect(verified({ tree: "other" })).toBe("verified=false\n");
	expect(verified({ merged: false })).toBe("verified=false\n");
	expect(verified({ run: "failure" })).toBe("verified=false\n");
	expect(verified({ job: "skipped" })).toBe("verified=false\n");
});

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

// The gate reviewer: fake npm and claude, real jq.
writeFileSync(join(cwd, "npm"), "#!/bin/sh\n", { mode: 0o755 });
writeFileSync(join(cwd, "claude"), `#!/bin/sh\ncat > /dev/null\nprintf '%s' "$CLAUDE_OUTPUT"\n`, { mode: 0o755 });
execFileSync("mkdir", ["-p", join(cwd, "tools/ci")]);
execFileSync("cp", [resolve("tools/ci/review.md"), join(cwd, "tools/ci/review.md")]);

const review = (output: object | null, secrets = { GH_TOKEN: "reviewer", CLAUDE_CODE_OAUTH_TOKEN: "token" }) =>
	spawnSync("bash", [resolve("tools/ci/review.sh")], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			...secrets,
			BASE_SHA: "b".repeat(40),
			HEAD_SHA: sha,
			PR_NUMBER: "5",
			CLAUDE_CODE_VERSION: "2.1.345",
			REVIEW_MODEL: "claude-opus-5-5",
			CLAUDE_OUTPUT: JSON.stringify(output),
			RESPONSES: JSON.stringify({ [`${repo}/pulls/5/reviews`]: {} }),
		},
	});
const posted = () => calls().filter(([area, path]) => area === "api" && path === `${repo}/pulls/5/reviews`);
const verdict = (decision: string, findings: object[] = []) => ({
	[structuredOutput]: { decision, summary: "Checked the gates", findings },
});

it("stays inactive without a reviewer account and model access", () => {
	const result = review(verdict("approve"), { GH_TOKEN: "", CLAUDE_CODE_OAUTH_TOKEN: "" });
	expect(result.status).toBe(0);
	expect(result.stdout).toContain("No gate reviewer is configured");
	expect(calls()).toEqual([]);
});

it("posts the verdict for the exact head and names both commits in the prompt", () => {
	expect(review(verdict("approve")).status).toBe(0);
	expect(posted()).toHaveLength(1);
	expect(posted()[0]).toEqual(expect.arrayContaining([`commit_id=${sha}`, "event=APPROVE"]));
	expect(readFileSync(join(cwd, ".review/prompt.md"), "utf8")).toContain(
		`BASE is \`${"b".repeat(40)}\` and HEAD is \`${sha}\``,
	);
});

const blocking = { file: "vitest.config.ts", line: 27, severity: "blocking", problem: "Lowers the coverage threshold" };
const suggestion = { file: "tools/ci/report.js", line: 9, severity: "suggestion", problem: "Name the run link" };
const blockingList = "\n\nBlocking:\n- `vitest.config.ts:27`: Lowers the coverage threshold";
const suggestionList = "\n\nSuggestions:\n- `tools/ci/report.js:9`: Name the run link";

it.each([
	["approve", [suggestion], "APPROVE", suggestionList],
	["approve", [blocking, suggestion], "REQUEST_CHANGES", blockingList + suggestionList],
	["request_changes", [suggestion], "REQUEST_CHANGES", suggestionList],
])("turns %s with findings %j into %s, blocking findings first", (decision, findings, event, lists) => {
	writeFileSync(join(cwd, "calls.log"), "");
	expect(review(verdict(decision, findings)).status).toBe(0);
	expect(posted()[0]).toEqual(
		expect.arrayContaining([`event=${event}`, `body=Gate review of ${sha}: Checked the gates${lists}`]),
	);
});

it.each([null, { [isError]: true, result: "Failed to authenticate" }, verdict("merge")])(
	"posts no review for a malformed verdict %j",
	(output) => {
		expect(review(output).status).not.toBe(0);
		expect(posted()).toEqual([]);
	},
);
