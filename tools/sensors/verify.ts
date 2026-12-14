import { type Command, run } from "./run.ts";

process.env["BROWSER_REQUIRE_FULL"] = "1";
const steps: Command[][] = [
	[["npm", "run", "check"]],
	[["npm", "run", "storybook:check"]],
	[["npm", "run", "release:pack"]],
	[
		["npm", "run", "test:browser"],
		["npm", "run", "mutation"],
	],
	[["node", "tools/sensors/evidence.js"]],
];

if (!(await run("verify", steps))) {
	process.exitCode = 1;
}
