import { globSync, readFileSync } from "node:fs";

// Catch missing reporters even when their parent command exited successfully.
const browser = JSON.parse(readFileSync("reports/browser/summary.json", "utf8"));
if (browser.full !== true || browser.status !== "passed" || !(browser.tests > 0)) {
	throw new Error("Incomplete browser matrix. See reports/browser/summary.json");
}
for (const path of ["reports/unit.json", "reports/mutation/mutation.json"]) {
	JSON.parse(readFileSync(path, "utf8"));
}
if (globSync("reports/package/*.tgz").length !== 1) {
	throw new Error("Expected a single checked package. Run pnpm run release:pack");
}
