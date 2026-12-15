import { overlapStages } from "../parallel.ts";
import { type Command, run } from "./run.ts";

process.env["BROWSER_REQUIRE_FULL"] = "1";
const check: Command = ["pnpm", "run", "check"];
const mutation: Command = ["pnpm", "run", "mutation"];
const evidence: Command = ["node", "tools/sensors/evidence.js"];
// Every machine runs the same checks. With spare cores, mutation testing starts after the
// static checks and runs beside the build, package and browser checks instead of after them.
const steps: Command[][] = overlapStages()
	? [[check], [["run-s", "storybook:check", "release:pack", "test:browser"], mutation], [evidence]]
	: [
			[check],
			[["pnpm", "run", "storybook:check"]],
			[["pnpm", "run", "release:pack"]],
			[["pnpm", "run", "test:browser"], mutation],
			[evidence],
		];

if (!(await run("verify", steps))) {
	process.exitCode = 1;
}
