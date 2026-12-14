import { execFileSync } from "node:child_process";
import { existsSync, globSync, readFileSync, writeFileSync } from "node:fs";
import process from "node:process";

import ts from "typescript";

import { changes, revision } from "./inputs.ts";
import { directory, readiness } from "./state.ts";

const selection = (record) => JSON.stringify([record.input, record.steps]);

const trend = (entries) => {
	const durations = entries.map((r) => r.duration).sort((a, b) => a - b);
	const failures = entries.filter((r) => r.status === "failed");
	const failuresByInput = new Set(failures.map(selection));
	const successes = entries.filter((r) => r.status === "passed");
	return {
		runs: entries.length,
		p95ms: durations[Math.ceil(entries.length * 0.95) - 1],
		failures: failures.length,
		stale: entries.filter((r) => r.status === "stale").length,
		repeated: entries.length - new Set(entries.map(selection)).size,
		inconsistent: successes.filter((r) => failuresByInput.has(selection(r))).length,
	};
};

// Suggest near-duplicate implementations for review. Never merge them automatically.
const similarFunctions = () => {
	const groups = new Map();
	for (const path of globSync("src/**/*.{ts,tsx}")) {
		const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.Latest);
		const visit = (node) => {
			if (ts.isFunctionLike(node) && node.body) {
				const tokens = [];
				const collect = (child) => {
					tokens.push(child.kind);
					ts.forEachChild(child, collect);
				};
				collect(node.body);
				const key = tokens.join(",");
				const location = `${path}:${source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1}`;
				if (tokens.length >= 35) {
					groups.set(key, [...(groups.get(key) ?? []), location]);
				}
			}
			ts.forEachChild(node, visit);
		};
		visit(source);
	}
	return [...groups.values()].filter((group) => group.length > 1);
};

const outdated = () => {
	const args = ["outdated", "--json", "--fetch-retries=0", "--fetch-timeout=10000"];
	try {
		return JSON.parse(execFileSync("npm", args, { encoding: "utf8" }));
	} catch (error) {
		if (error.status === 1 && error.stdout) {
			return JSON.parse(error.stdout);
		}
		return { unavailable: "Retry npm outdated when the registry is reachable" };
	}
};

const input = revision();
const history = `${directory}/history.jsonl`;
if (!existsSync(history) || readiness().code !== 0) {
	throw new Error("Run npm run verify on this revision before health");
}
const runs = readFileSync(history, "utf8")
	.trim()
	.split("\n")
	.slice(-250)
	.map((row) => JSON.parse(row));
const trends = Object.entries(Object.groupBy(runs, (run) => run.scope)).map(([scope, entries]) => [
	scope,
	trend(entries),
]);
const report = {
	input,
	trends: Object.fromEntries(trends),
	reviewSimilarFunctions: similarFunctions(),
	changedFiles: changes().length,
	outdated: outdated(),
};
writeFileSync(`${directory}/health.json`, JSON.stringify(report, null, 2));
process.stdout.write(`Health: ${JSON.stringify(report.trends)}\nReview: ${directory}/health.json\n`);
