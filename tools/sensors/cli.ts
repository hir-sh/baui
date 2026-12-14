import { changes } from "./inputs.ts";
import { component, fast, unit } from "./plan.ts";
import { type Command, run } from "./run.ts";

const [scope, ...args] = process.argv.slice(2);
const paths = () => (args.length ? args : changes());
const incremental: Command[][] = [[["stryker", "run", "--incremental"]], [["node", "tools/mutations.js"]]];
const main = async () => {
	switch (scope ?? "") {
		case "incremental":
			return run("incremental", incremental);
		case "check":
			return run("check", fast(paths()));
		case "test":
			return run("test", [[unit(paths())]]);
		case "component":
			return run("component", component(args[0] ?? "", args[1]));
		default:
			throw new Error("Unknown sensor");
	}
};
if (!(await main())) {
	process.exitCode = 1;
}
