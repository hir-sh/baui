import { globSync, readFileSync } from "node:fs";
import { sep } from "node:path";

import { checkSource } from "./policy.ts";

const files = new Set(
	globSync("{src,tests,e2e}/**/*", { withFileTypes: true })
		.filter((entry) => entry.isFile())
		.map((entry) => `${entry.parentPath}/${entry.name}`.split(sep).join("/")),
);

for (const path of files) {
	if (!path.startsWith("src/")) {
		continue;
	}
	for (const error of checkSource(path, readFileSync(path, "utf8"), files)) {
		process.stderr.write(`${error}\n`);
		process.exitCode = 1;
	}
}
