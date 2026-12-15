import { execFileSync, spawnSync } from "node:child_process";
import process from "node:process";

import lint from "@commitlint/lint";
import load from "@commitlint/load";

const { BASE_SHA, HEAD_SHA, PR_BASE, PR_BRANCH, PR_TITLE } = process.env;
const config = await load();

const check = async (message, label) => {
	if (!message.trim()) {
		throw new Error(`Empty message: ${label}`);
	}
	const { errors, warnings } = await lint(message, config.rules, {
		defaultIgnores: config.defaultIgnores,
		parserOpts: config.parserPreset.parserOpts,
		plugins: config.plugins,
	});
	for (const issue of [...errors, ...warnings]) {
		process.stderr.write(`${label}: ${issue.message} [${issue.name}]\n`);
		process.exitCode = 1;
	}
};

const checkBranch = () => {
	if (PR_BASE !== "main") {
		throw new Error("Target main for all pull requests");
	}
	const branch = /^(?:feat|fix|chore|hotfix)\/(?:[A-Z][A-Z0-9]+-\d+-)?[a-z0-9]+(?:-[a-z0-9]+)*$/u;
	if (!branch.test(PR_BRANCH) && !PR_BRANCH.startsWith("dependabot/")) {
		throw new Error("Use a short feat/, fix/, chore/ or hotfix/ branch from main");
	}
};

const commits = () => {
	for (const sha of [BASE_SHA, HEAD_SHA]) {
		if (!/^[0-9a-f]{40}$/u.test(sha)) {
			throw new Error("Expected BASE_SHA and HEAD_SHA");
		}
	}
	// A force-push leaves the previous tip unknown. Then every commit up to the new tip is checked.
	const known = spawnSync("git", ["cat-file", "-e", `${BASE_SHA}^{commit}`]).status === 0;
	const range = /^0+$/u.test(BASE_SHA) || !known ? HEAD_SHA : `${BASE_SHA}..${HEAD_SHA}`;
	const output = execFileSync("git", ["log", "-z", "--format=%h%x00%P%x00%B", range], {
		encoding: "utf8",
	});
	if (!output) {
		throw new Error("No commits in range");
	}
	return output.split("\0");
};

if (PR_TITLE !== undefined) {
	checkBranch();
	await check(PR_TITLE, "PR title");
}

const entries = commits();
for (let index = 0; index < entries.length - 1; index += 3) {
	const [sha, parents, message] = entries.slice(index, index + 3);
	if (parents.includes(" ")) {
		throw new Error(`${sha}: rebase instead of merging branches`);
	}
	await check(message, sha);
	if (PR_TITLE !== undefined && /^[^:\n]+!:/u.test(message) && !/^[^:]+!:/u.test(PR_TITLE)) {
		throw new Error(`${sha}: include the breaking change marker in the PR title`);
	}
}
