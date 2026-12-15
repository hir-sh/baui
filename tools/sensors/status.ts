import { existsSync, readFileSync } from "node:fs";
import { matchesGlob } from "node:path";

import { changes } from "./inputs.ts";
import { describe, readiness } from "./state.ts";

const scope = "reports/sensors/scope.txt";
if (existsSync(scope)) {
	const allowed = readFileSync(scope, "utf8").split(/\r?\n/u).filter(Boolean);
	const extra = changes().filter((path) => !allowed.some((pattern) => matchesGlob(path, pattern)));
	if (extra.length) {
		process.stderr.write(`Review changes outside task scope: ${JSON.stringify(extra)}\n`);
	}
}

const { code, readings } = readiness();
for (const record of readings) {
	process.stdout.write(`${describe(record)}\n`);
}
if (code === 2) {
	process.stderr.write("No complete result. Finish pending checks and run pnpm run verify before handoff.\n");
}
process.exitCode = code;
