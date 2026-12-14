import { readdirSync, readFileSync } from "node:fs";

import { checkDirectory, checkSource } from "./policy.ts";
import { storyPaths } from "./storybookCoverage.ts";

const files = new Set<string>();
const errors: string[] = [];

const scan = (directory: string) => {
	const entries = readdirSync(directory, { withFileTypes: true });
	errors.push(...checkDirectory(directory, entries.length));
	for (const entry of entries) {
		const path = `${directory}/${entry.name}`;
		if (entry.isDirectory()) {
			scan(path);
		} else if (entry.isFile()) {
			files.add(path);
		}
	}
};

for (const root of ["src", "tests", "e2e", "tools", "docs", "stories"]) {
	scan(root);
}

for (const path of storyPaths(readFileSync("src/index.ts", "utf8")).values()) {
	if (!files.has(path)) {
		errors.push(`src/index.ts: missing ${path}`);
	} else if (!/\bexport\s+const\s+Translated\b/u.test(readFileSync(path, "utf8"))) {
		errors.push(`${path}: export a Translated story with Arabic content and lang.`);
	}
}

for (const path of files) {
	if (!path.startsWith("src/") && !/^(?:tests|e2e)\/components\//u.test(path) && !path.endsWith(".stories.tsx")) {
		continue;
	}
	errors.push(...checkSource(path, readFileSync(path, "utf8"), files));
}
for (const error of errors) {
	process.stderr.write(`${error}\n`);
	process.exitCode = 1;
}
