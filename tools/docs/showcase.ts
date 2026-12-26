import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

import { readBarrels } from "../storybookCoverage.ts";
import { missingExamples, missingMessage } from "./examples.ts";

// `pnpm run docs:showcase`, part of `pnpm run check`, fails while a public component has no example
// page in English and Arabic. Layout / Shell / All Components collects these pages, and
// `pnpm run storybook:check` fails while a component is missing there. The Forma showcase uses only
// the components that a shop needs.
const read = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : undefined);
const missing = missingExamples(readBarrels(), read);
if (missing.length) {
	process.stderr.write(`${missingMessage(missing)}\n`);
	process.exitCode = 1;
} else {
	process.stdout.write("Every public component has its own example in English and Arabic.\n");
}
