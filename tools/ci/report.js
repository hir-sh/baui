import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

// Nobody watches the Actions tab. Main's results become issues that agents pick up:
// a failure opens or updates one issue, the next pass closes it, and the weekly health
// report keeps one issue current.
const { GITHUB_EVENT_NAME, GITHUB_REPOSITORY, GITHUB_RUN_ID, GITHUB_SERVER_URL, GITHUB_SHA } = process.env;
const [mode, healthFile] = process.argv.slice(2);

const gh = (...args) => execFileSync("gh", [...args, "--repo", GITHUB_REPOSITORY], { encoding: "utf8" });
const run = `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}`;
const where = `${GITHUB_EVENT_NAME} run ${run} at ${GITHUB_SHA}`;

const openIssue = (label) =>
	JSON.parse(gh("issue", "list", "--label", label, "--state", "open", "--json", "number", "--limit", "1"))[0]?.number;

const upsert = (label, title, body) => {
	gh("label", "create", label, "--force", "--color", "B60205");
	const number = openIssue(label);
	if (number) {
		gh("issue", "edit", String(number), "--body", body);
		gh("issue", "comment", String(number), "--body", `Updated by the ${where}.`);
		return;
	}
	gh("issue", "create", "--label", label, "--title", title, "--body", body);
};

if (mode === "failed") {
	upsert(
		"quality-failure",
		"Quality fails on main",
		`The ${where} failed.\n\nOpen the run and read the log of the failed job. Its reports are in that job's \`quality-reports-*\` artifact. Reproduce with \`pnpm run verify\` on that commit, fix the cause in a pull request and link this issue. The next passing run on main closes it.`,
	);
} else if (mode === "passed") {
	const number = openIssue("quality-failure");
	if (number) {
		gh("issue", "close", String(number), "--comment", `Passed in the ${where}.`);
	}
} else if (mode === "health") {
	if (!existsSync(healthFile)) {
		throw new Error(`Missing ${healthFile}`);
	}
	const report = readFileSync(healthFile, "utf8").slice(0, 60000);
	upsert(
		"health",
		"Weekly health report",
		`Health report from the ${where}.\n\nReview trends, similar functions and outdated dependencies. Open focused pull requests for real problems.\n\n\`\`\`json\n${report}\n\`\`\``,
	);
} else {
	throw new Error("Use failed, passed or health");
}
