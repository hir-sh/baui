import { type Command, run } from "./run.ts";

process.env["BROWSER_REQUIRE_FULL"] = "1";
const steps: Command[][] = [
	[["pnpm", "run", "check"]],
	[["pnpm", "run", "storybook:check"]],
	[["pnpm", "run", "release:pack"]],
	[
		["pnpm", "run", "test:browser"],
		["pnpm", "run", "mutation"],
	],
	[["node", "tools/sensors/evidence.js"]],
];

if (!(await run("verify", steps))) {
	process.exitCode = 1;
}
