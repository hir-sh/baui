import { existsSync, readFileSync } from "node:fs";
import process from "node:process";

import { barrelPath, missingComponents, missingMessage, renderedComponents } from "./rendered.ts";

// `pnpm run docs:showcase`, part of `pnpm run check`, fails while a public component is missing
// from the Forma showcase, so the flagship example always shows the whole library.
const read = (path: string) => (existsSync(path) ? readFileSync(path, "utf8") : undefined);
const missing = missingComponents(readFileSync(barrelPath, "utf8"), renderedComponents(read));
if (missing.length) {
	process.stderr.write(`${missingMessage(missing)}\n`);
	process.exitCode = 1;
} else {
	process.stdout.write("The Forma showcase renders every public component.\n");
}
