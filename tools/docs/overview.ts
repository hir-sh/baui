import process from "node:process";

import { syncReadme } from "./readme.ts";

// `pnpm run docs:overview` rewrites the component list in README.md. `pnpm run docs:check`, part of
// `pnpm run check`, fails while the list differs from src/index.ts and the catalog.
const result = await syncReadme(process.argv.includes("--check") ? "check" : "write");
if (result === "stale") {
	process.stderr.write(
		"The component list in README.md is stale. Run pnpm run docs:overview and commit README.md.\n",
	);
	process.exitCode = 1;
} else {
	process.stdout.write(`The component list in README.md is ${result}.\n`);
}
