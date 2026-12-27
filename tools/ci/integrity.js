import { execFileSync } from "node:child_process";
import process from "node:process";

const { BASE_SHA, GATE_REVIEWERS, GITHUB_REPOSITORY, HEAD_SHA, PR_AUTHOR, PR_NUMBER } = process.env;

const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

// Only plain library sources and prose are unprotected. New gate configs, fixtures and
// baselines are protected without maintaining a path list. Agent instructions, the gate
// reviewer's guide and the design guide steer later reviews, so they stay protected. Protected changes need the
// explanation and evidence that docs/github.md asks for, and the log lists them.
const protectedPath = (path) => {
	if (
		/baseline|snapshot|threshold|budget|(?:^|\/)(?:AGENTS|CLAUDE)\.md$|^docs\/(?:design|github)\.md$/iu.test(path)
	) {
		return true;
	}
	return !/^(?:src\/(?:[\w-]+\/)*[\w-]+\.(?:tsx?|css)|docs\/.+\.md|README\.md)$/u.test(path);
};

const approved = () => {
	const reviewers = new Set((GATE_REVIEWERS ?? "").toLowerCase().split(/[\s,]+/u));
	reviewers.delete(PR_AUTHOR.toLowerCase());
	reviewers.delete("");
	const endpoint = `repos/${GITHUB_REPOSITORY}/pulls/${PR_NUMBER}/reviews?per_page=100`;
	const pages = execFileSync("gh", ["api", "--paginate", "--slurp", endpoint], {
		encoding: "utf8",
	});
	const latest = new Map();
	for (const review of JSON.parse(pages).flat()) {
		const login = review.user?.login?.toLowerCase();
		if (!reviewers.has(login)) {
			continue;
		}
		if (review.state !== "COMMENTED") {
			latest.set(login, review);
		}
	}
	return [...latest.values()].some((r) => r.state === "APPROVED" && r.commit_id === HEAD_SHA);
};

for (const sha of [BASE_SHA, HEAD_SHA]) {
	if (!/^[a-f0-9]{40}$/u.test(sha)) {
		throw new Error("Expected BASE_SHA and HEAD_SHA");
	}
}
const changed = git("diff", "--no-renames", "--name-only", "-z", `${BASE_SHA}...${HEAD_SHA}`, "--")
	.split("\0")
	.filter(Boolean)
	.filter(protectedPath);

if (changed.includes("package.json")) {
	const seed = (sha) => JSON.parse(git("show", `${sha}:package.json`)).version;
	if (seed(BASE_SHA) !== seed(HEAD_SHA)) {
		throw new Error("Keep the package version seed fixed");
	}
}
if (changed.length) {
	process.stdout.write(`Protected changes: ${JSON.stringify(changed)}\n`);
}
// Every change needs the gate reviewer's live approval of its head commit, so a withdrawn
// approval blocks too. The ruleset also requires the reviewer app's own gate-review check, which
// no workflow can fake.
if (!approved()) {
	throw new Error(`Ask a gate reviewer to approve ${HEAD_SHA}, then rerun this job. See docs/github.md`);
}
