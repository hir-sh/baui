import { globSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const report = JSON.parse(readFileSync("reports/unit.json", "utf8"));
const files = new Map(report.testResults.map((file) => [file.name, file.assertionResults]));
for (const path of globSync(["tests/**/*.test.{ts,tsx}", "src/components/*/*/*.test.tsx"])) {
	const results = files.get(resolve(path));
	if (!results?.length) {
		throw new Error(`${path}: expected tests were not collected`);
	}
	for (const test of results) {
		if (test.status !== "passed") {
			throw new Error(`${path}: ${test.fullName} was ${test.status}`);
		}
	}
}
if (!report.success || !report.numPassedTests || report.numTotalTests !== report.numPassedTests) {
	throw new Error("Incomplete unit test report");
}
