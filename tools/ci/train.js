import { execFileSync } from "node:child_process";
import process from "node:process";

// The ruleset merges a pull request only once it is up to date with main, and a repository of a
// personal account has no merge queue. So each run rebases at most one auto-merge pull request
// that waits behind main, lowest number first, and only while no up-to-date one still runs checks
// that could merge it. Verify and the gate review then run for one pull request at a time.
const repository = process.env.GITHUB_REPOSITORY;
const api = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }));
const say = (line) => process.stdout.write(`${line}\n`);
const failures = new Set(["failure", "cancelled", "timed_out", "action_required", "startup_failure"]);
// The app posts gate-review only with a verdict, so its failure is always for the author. The other
// gate jobs fail without one, for example when a review stops at a usage limit, and then need a
// fresh run on a new head, not the author.
const gateJobs = new Set(["ai-review", "post", "gate-integrity"]);
const rebase =
	"mutation($id: ID!) { updatePullRequestBranch(input: { pullRequestId: $id, updateMethod: REBASE }) { clientMutationId } }";

// The latest run of each check on a commit: whether any still runs, and which failures need the author.
const checks = (sha) => {
	const latest = new Map();
	for (const run of api(`repos/${repository}/commits/${sha}/check-runs?per_page=100`).check_runs) {
		if ((latest.get(run.name)?.id ?? 0) < run.id) {
			latest.set(run.name, run);
		}
	}
	const runs = [...latest.values()];
	return {
		pending: runs.some((run) => run.status !== "completed"),
		failed: runs.filter((run) => failures.has(run.conclusion) && !gateJobs.has(run.name)).map((run) => run.name),
	};
};

const busy = [];
const ready = [];
const open = api(`repos/${repository}/pulls?state=open&per_page=100`)
	.filter((pull) => pull.auto_merge && !pull.draft)
	.sort((a, b) => a.number - b.number);
for (const { number } of open) {
	const pull = api(`repos/${repository}/pulls/${number}`);
	const { failed, pending } = checks(pull.head.sha);
	const state = pull.mergeable_state;
	if (failed.length) {
		say(`#${number} waits for its author: ${failed.join(", ")} failed.`);
	} else if (state === "dirty") {
		say(`#${number} waits for its author: it conflicts with main.`);
	} else if (state !== "behind") {
		if (pending) {
			busy.push(`#${number}`);
		} else if (state === "unknown") {
			say(`#${number} waits until GitHub knows whether it is behind main.`);
		}
	} else if (pending) {
		say(`#${number} is behind and still runs checks.`);
	} else {
		ready.push(pull);
	}
}

if (busy.length) {
	say(`Nothing rebased while ${busy.join(", ")} runs checks on the current main.`);
} else if (!ready.length) {
	say("Nothing to rebase.");
} else {
	// A rebase can fail, for example on a workflow change that the app may not push. Try the next one.
	const rebased = ready.find((pull) => {
		try {
			execFileSync("gh", ["api", "graphql", "-f", `query=${rebase}`, "-f", `id=${pull.node_id}`], {
				stdio: ["ignore", "ignore", "pipe"],
			});
			return true;
		} catch (error) {
			// Escaped like every workflow command, so the error text cannot start a command of its own.
			const reason = String(error.stderr)
				.trim()
				.replaceAll("%", "%25")
				.replaceAll("\r", "%0D")
				.replaceAll("\n", "%0A");
			say(`::warning::Could not rebase #${pull.number}: ${reason}`);
			return false;
		}
	});
	say(rebased ? `Rebased #${rebased.number} onto main.` : "Rebased nothing.");
}
