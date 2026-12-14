import { globSync, readFileSync } from "node:fs";
import { sep } from "node:path";

import { checkSources } from "./sources.ts";

const files = globSync("src/**/*.{ts,tsx,css}").sort();
const sources = new Map(files.map((file) => [file.split(sep).join("/"), readFileSync(file, "utf8")]));

for (const problem of checkSources(sources)) {
	process.stderr.write(`${problem}\n`);
	process.exitCode = 1;
}
