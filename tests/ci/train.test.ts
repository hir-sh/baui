// @vitest-environment node
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it } from "vitest";

import { calls, cwd, env, repo } from "./fakes.ts";

interface Run {
	name: string;
	id?: number;
	status?: string;
	conclusion?: string;
	summary?: string;
}
interface Pull {
	number: number;
	state: string;
	runs?: Run[];
	draft?: boolean;
	autoMerge?: boolean;
}

const passed: Run[] = [
	{ name: "verify", conclusion: "success" },
	{ name: "gate-review", conclusion: "success" },
];
const running: Run[] = [{ name: "verify", status: "in_progress" }];
// Field names from GitHub, kept out of identifiers.
const [autoMerge, nodeId, mergeableState, checkRuns] = ["auto_merge", "node_id", "mergeable_state", "check_runs"];
const blocked: Run[] = [
	{ name: "gate-review", conclusion: "failure", summary: "Blocking:\n- src/a.ts:1: Wrong." },
	{ name: "gate-integrity", conclusion: "failure" },
];

// Runs the train against fake GitHub answers, where a rebase fails without a GraphQL answer.
// Returns its log and the pull requests it rebased.
const train = (pulls: Pull[], rebaseAnswer: object | null = {}, path = env.PATH) => {
	const responses: Record<string, unknown> = {
		...(rebaseAnswer && { graphql: rebaseAnswer }),
		[`${repo}/pulls?state=open&per_page=100`]: pulls.map((pull) => ({
			number: pull.number,
			draft: pull.draft ?? false,
			[autoMerge]: pull.autoMerge === false ? null : { method: "rebase" },
		})),
	};
	for (const pull of pulls) {
		const sha = `head${String(pull.number)}`;
		responses[`${repo}/pulls/${String(pull.number)}`] = {
			number: pull.number,
			[nodeId]: `PR_${String(pull.number)}`,
			[mergeableState]: pull.state,
			head: { sha },
		};
		responses[`${repo}/commits/${sha}/check-runs?per_page=100`] = {
			[checkRuns]: (pull.runs ?? passed).map((run, index) => ({
				id: run.id ?? index + 1,
				name: run.name,
				status: run.status ?? "completed",
				conclusion: run.conclusion ?? null,
				output: { summary: run.summary ?? null },
			})),
		};
	}
	const result = spawnSync(process.execPath, [resolve("tools/ci/train.js")], {
		cwd,
		encoding: "utf8",
		env: { ...env, PATH: path, RESPONSES: JSON.stringify(responses) },
	});
	expect(result.stderr).toBe("");
	expect(result.status).toBe(0);
	const rebases = calls().filter((call) => call[1] === "graphql");
	for (const call of rebases) {
		expect(call[3]).toContain("updatePullRequestBranch(input: { pullRequestId: $id, updateMethod: REBASE })");
	}
	return { log: result.stdout.trim().split("\n"), rebased: rebases.map((call) => call[5]) };
};

it("rebases the lowest auto-merge pull request that waits behind main", () => {
	const { log, rebased } = train([
		{ number: 9, state: "behind" },
		{ number: 4, state: "behind" },
		{ number: 3, state: "behind", draft: true },
		{ number: 2, state: "behind", autoMerge: false },
		{ number: 7, state: "clean" },
	]);
	expect(rebased).toEqual(["id=PR_4"]);
	expect(log).toEqual(["Rebased #4 onto main."]);
});

it("waits while an up-to-date pull request runs checks that could merge it", () => {
	const { log, rebased } = train([
		{ number: 5, state: "blocked", runs: running },
		{ number: 6, state: "behind" },
	]);
	expect(rebased).toEqual([]);
	expect(log).toEqual(["Nothing rebased while #5 runs checks on the current main."]);
});

it("leaves to their authors the pull requests that only they can fix", () => {
	const { log, rebased } = train([
		{ number: 1, state: "blocked", runs: [...running, ...blocked] },
		{
			number: 2,
			state: "behind",
			runs: [
				{ name: "verify", conclusion: "success" },
				{ name: "verify", id: 9, conclusion: "failure" },
			],
		},
		{ number: 3, state: "dirty" },
		{ number: 4, state: "behind", runs: [...blocked, { name: "verify", id: 5, status: "queued" }] },
		{ number: 5, state: "behind", runs: running },
		{
			number: 6,
			state: "behind",
			runs: [
				{ name: "gate-review", conclusion: "failure", summary: "Unreadable:\n- assets/data.bin" },
				{ name: "gate-integrity", conclusion: "failure" },
			],
		},
		{ number: 7, state: "unknown" },
	]);
	expect(rebased).toEqual([]);
	expect(log).toEqual([
		"#1 waits for its author: gate-review failed.",
		"#2 waits for its author: verify failed.",
		"#3 waits for its author: it conflicts with main.",
		"#4 waits for its author: gate-review failed.",
		"#5 is behind and still runs checks.",
		"#6 waits for its author: gate-review failed.",
		"#7 waits until GitHub knows whether it is behind main.",
		"Nothing to rebase.",
	]);
});

// A review that stops before its verdict, for example at a usage limit, fails ai-review and
// gate-integrity and posts no gate-review check.
it("rebases a pull request whose review stopped before a verdict or whose check passed on retry", () => {
	const { log, rebased } = train([
		{ number: 1, state: "behind", runs: running },
		{
			number: 2,
			state: "behind",
			runs: [
				{ name: "verify", conclusion: "failure" },
				{ name: "verify", id: 8, conclusion: "success" },
				{ name: "ai-review", conclusion: "failure" },
				{ name: "post", conclusion: "skipped" },
				{ name: "gate-integrity", conclusion: "failure" },
			],
		},
	]);
	expect(rebased).toEqual(["id=PR_2"]);
	expect(log).toEqual(["#1 is behind and still runs checks.", "Rebased #2 onto main."]);
});

it("warns and tries the next pull request when GitHub refuses a rebase", () => {
	const { log, rebased } = train(
		[
			{ number: 1, state: "behind" },
			{ number: 2, state: "behind" },
		],
		null,
	);
	expect(rebased).toEqual(["id=PR_1", "id=PR_2"]);
	expect(log).toEqual([
		"::warning::Could not rebase #1: gh: Not Found (HTTP 404)",
		"::warning::Could not rebase #2: gh: Not Found (HTTP 404)",
		"Rebased nothing.",
	]);
});

it("escapes GitHub's refusal so it cannot start a workflow command of its own", () => {
	const refusing = join(cwd, "refusing");
	mkdirSync(refusing);
	writeFileSync(
		join(refusing, "gh"),
		`#!/bin/sh\nif [ "$2" = graphql ]; then printf 'Refused at 100%%\\r\\n::error::Injected\\n' >&2; exit 1; fi\nexec "${cwd}/gh" "$@"\n`,
		{ mode: 0o755 },
	);
	const { log } = train([{ number: 1, state: "behind" }], {}, `${refusing}:${env.PATH}`);
	expect(log).toEqual([
		"::warning::Could not rebase #1: Refused at 100%25%0D%0A::error::Injected",
		"Rebased nothing.",
	]);
});
