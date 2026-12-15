import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import process from "node:process";

const { GITHUB_OUTPUT, GITHUB_REPOSITORY, GITHUB_SHA } = process.env;

const api = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8" }));
const repo = `repos/${GITHUB_REPOSITORY}`;
const tree = execFileSync("git", ["rev-parse", `${GITHUB_SHA}^{tree}`], { encoding: "utf8" }).trim();

// A rebase merge onto an up-to-date branch keeps the tree of the pull request head. That
// tree passed verification if the latest Quality run for the head verified it. Main then
// only packs and publishes. Any other push, schedule or manual run verifies in full.
const verifiedHead = ({ head }) => {
	if (api(`${repo}/git/commits/${head.sha}`).tree.sha !== tree) {
		return false;
	}
	const runs = api(`${repo}/actions/workflows/quality.yml/runs?event=pull_request&head_sha=${head.sha}`);
	const [latest] = runs.workflow_runs;
	if (latest?.conclusion !== "success") {
		return false;
	}
	return api(`${repo}/actions/runs/${latest.id}/jobs`).jobs.some(
		(job) => job.name === "verify" && job.conclusion === "success",
	);
};

const pulls = api(`${repo}/commits/${GITHUB_SHA}/pulls`).filter((pull) => pull.merged_at && pull.base.ref === "main");
const verified = pulls.some(verifiedHead);
appendFileSync(GITHUB_OUTPUT, `verified=${verified}\n`);
process.stdout.write(
	verified
		? `Reusing the pull request's verification of tree ${tree}\n`
		: "No verified pull request head has this tree\n",
);
