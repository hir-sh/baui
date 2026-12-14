import { execFileSync } from "node:child_process";
import process from "node:process";

import ruleset from "../../.github/main.ruleset.json" with { type: "json" };
import { lock } from "./run.ts";

const number = process.argv[2];
if (!/^\d+$/u.test(number)) {
	throw new Error("Use npm run pr:watch -- <PR number>");
}
const release = lock(`pr-${number}`);
const inspect = () =>
	JSON.parse(
		execFileSync(
			"gh",
			["pr", "view", number, "--json", "headRefOid,baseRefOid,state,url,reviewDecision,isDraft,mergeStateStatus"],
			{ encoding: "utf8" },
		),
	);

const checkResults = (checks) => {
	const required = ruleset.rules.find((rule) => rule.type === "required_status_checks");
	for (const { context } of required.parameters.required_status_checks) {
		if (!checks.some((item) => item.name === context)) {
			throw new Error(`Missing check: ${context}`);
		}
	}
	const failed = checks.filter((item) => item.bucket !== "pass");
	if (!checks.length || failed.length) {
		throw new Error(`Incomplete checks: ${JSON.stringify(failed)}`);
	}
};

const ready = (pr, checks) => {
	checkResults(checks);
	if (pr.state !== "OPEN" || pr.isDraft || pr.reviewDecision !== "APPROVED" || pr.mergeStateStatus !== "CLEAN") {
		throw new Error(`Not ready: ${JSON.stringify(pr)}`);
	}
};

try {
	const initial = inspect();
	execFileSync("gh", ["pr", "checks", number, "--required", "--watch", "--fail-fast", "--interval", "20"], {
		stdio: ["ignore", "ignore", "inherit"],
		timeout: 1_800_000,
	});
	const checks = JSON.parse(
		execFileSync("gh", ["pr", "checks", number, "--required", "--json", "name,bucket,link"], {
			encoding: "utf8",
		}),
	);
	const pr = inspect();
	if (pr.headRefOid !== initial.headRefOid || pr.baseRefOid !== initial.baseRefOid) {
		throw new Error("PR revision changed. Recheck the new diff and resume the watcher.");
	}
	ready(pr, checks);
	process.stdout.write(`${pr.url} ready at ${pr.headRefOid}\n`);
} catch (error) {
	process.stderr.write(`${error.message}\nInspect: gh pr checks ${number} --required\n`);
	process.exitCode = 1;
} finally {
	release();
}
