import { readFileSync } from "node:fs";
import process from "node:process";

import { calculateMetrics } from "mutation-testing-metrics";

import config from "../stryker.config.json" with { type: "json" };

const { files } = JSON.parse(readFileSync("reports/mutation/mutation.json", "utf8"));
const minimum = config.thresholds.break;
if (calculateMetrics(files).metrics.totalValid === 0) {
	throw new Error("Stryker did not test any valid mutations");
}

for (const [path, file] of Object.entries(files)) {
	const { metrics } = calculateMetrics({ [path]: file });
	if (metrics.runtimeErrors + metrics.pending + metrics.ignored > 0) {
		process.stderr.write(`${path}: incomplete mutation results\n`);
		process.exitCode = 1;
	}
	if (metrics.mutationScore < minimum) {
		process.stderr.write(`${path}: mutation score ${metrics.mutationScore}% below ${minimum}%\n`);
		process.exitCode = 1;
	}
}
