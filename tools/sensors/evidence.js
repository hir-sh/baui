import { globSync, readFileSync } from "node:fs";
import process from "node:process";

const read = (path) => JSON.parse(readFileSync(path, "utf8"));

// Catch missing reporters even when their parent command exited successfully. CI checks each part
// in the job that writes its report. Without arguments, every part is checked.
const parts = {
	browser: () => {
		const browser = read("reports/browser/summary.json");
		if (browser.full !== true || browser.status !== "passed" || !(browser.tests > 0)) {
			throw new Error("Incomplete browser matrix. See reports/browser/summary.json");
		}
	},
	unit: () => read("reports/unit.json"),
	mutation: () => read("reports/mutation/mutation.json"),
	package: () => {
		if (globSync("reports/package/*.tgz").length !== 1) {
			throw new Error("Expected a single checked package. Run pnpm run release:pack");
		}
	},
};

const selected = process.argv.slice(2);
for (const name of selected.length ? selected : Object.keys(parts)) {
	if (!Object.hasOwn(parts, name)) {
		throw new Error(`Unknown evidence part: ${name}`);
	}
	parts[name]();
}
