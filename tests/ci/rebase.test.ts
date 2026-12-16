// @vitest-environment node
import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

import { expect, it } from "vitest";

import { calls, commitId, cwd, env, git, repo } from "./fakes.ts";

// A pull request approved at its first head, then rebased onto a newer main, as is and reworded.
// The fake model only leaves a trace, since a kept approval must not run it.
writeFileSync(join(cwd, "claude"), "#!/bin/sh\ntouch claude.ran\n", { mode: 0o755 });
writeFileSync(join(cwd, "base.ts"), "export const base = 1;\n");
git("add", "base.ts");
git("commit", "-q", "-m", "chore: Start main");
const olderMain = git("rev-parse", "HEAD");
writeFileSync(join(cwd, "pick.ts"), "export const pick = 1;\n");
git("add", "pick.ts");
git("commit", "-q", "-m", "feat: Pick one");
const approvedHead = git("rev-parse", "HEAD");
git("checkout", "-q", "--detach", olderMain);
writeFileSync(join(cwd, "later.ts"), "export const later = 1;\n");
git("add", "later.ts");
git("commit", "-q", "-m", "chore: Land another change");
const newerMain = git("rev-parse", "HEAD");
git("cherry-pick", approvedHead);
const rebasedHead = git("rev-parse", "HEAD");
git("commit", "-q", "--amend", "-m", "feat: Pick two");
const rewordedHead = git("rev-parse", "HEAD");
git("checkout", "-q", "--detach", rebasedHead);
writeFileSync(join(cwd, "pick.ts"), "export const pick =  1;\n");
git("commit", "-q", "-a", "--amend", "--no-edit");
const respacedHead = git("rev-parse", "HEAD");
// A merge of main into the approved head, and a merge with the same message that slips in a change.
git("checkout", "-q", "--detach", approvedHead);
git("merge", "-q", "--no-ff", "-m", "chore: Merge main", newerMain);
const mergedHead = git("rev-parse", "HEAD");
git("checkout", "-q", "--detach", approvedHead);
git("merge", "-q", "--no-ff", "--no-commit", newerMain);
writeFileSync(join(cwd, "slipped.ts"), "export const slipped = 1;\n");
git("add", "slipped.ts");
git("commit", "-q", "-m", "chore: Merge main");
const slippedHead = git("rev-parse", "HEAD");

const checkRuns = `${repo}/check-runs`;
type Decision = [state: string, commit: string];
const approved: Decision = ["APPROVED", approvedHead];
const step = (name: string, head: string, decisions: Decision[]) => {
	const result = spawnSync("bash", [resolve("tools/ci/review.sh"), name], {
		cwd,
		encoding: "utf8",
		env: {
			...env,
			BASE_SHA: newerMain,
			GATE_REVIEWERS: "gate-app[bot]",
			GH_TOKEN: "token",
			HEAD_SHA: head,
			LIVE_HEADS: JSON.stringify([head]),
			PR_NUMBER: "5",
			REVIEWER: "gate-app[bot]",
			RESPONSES: JSON.stringify({
				[checkRuns]: {},
				[`${repo}/pulls/5/reviews`]: decisions.map(([state, commit]) => ({
					user: { login: "gate-app[bot]" },
					state,
					[commitId]: commit,
					body: "Checked",
				})),
			}),
		},
	});
	if (result.status !== 0) {
		throw new Error(result.stderr);
	}
};

it("keeps the gate's approval when a rebase keeps every commit, without running the model", () => {
	for (const name of ["prepare", "run", "post"]) {
		step(name, rebasedHead, [approved]);
	}
	expect(existsSync(join(cwd, "claude.ran"))).toBe(false);
	const body = `Gate review of ${rebasedHead}: The same commits as ${approvedHead}, which this gate approved, with the same authors, messages and changes, now on a newer main. The approval carries over without a new review. Verify runs on the new base.`;
	expect(calls().filter((call) => call.some((arg) => arg.startsWith("event=")))).toEqual([
		expect.arrayContaining([`commit_id=${rebasedHead}`, "event=APPROVE", `body=${body}`]),
	]);
	expect(calls().filter((call) => call.includes(checkRuns))).toEqual([
		expect.arrayContaining([`head_sha=${rebasedHead}`, "conclusion=success"]),
	]);
});

it.each<[string, string, Decision[]]>([
	["a reworded commit", rewordedHead, [approved]],
	["a whitespace edit", respacedHead, [approved]],
	["a merge that slips in a change", slippedHead, [["APPROVED", mergedHead]]],
	["a later request for changes", rebasedHead, [approved, ["CHANGES_REQUESTED", approvedHead]]],
	["an approval of a commit Git cannot fetch", rebasedHead, [["APPROVED", "f".repeat(40)]]],
	["an approval that names no full commit ID", rebasedHead, [["APPROVED", approvedHead.slice(0, 12)]]],
])("reviews again after %s", (_, head, decisions) => {
	step("prepare", head, decisions);
	expect(existsSync(join(cwd, ".review/carried.txt"))).toBe(false);
});
