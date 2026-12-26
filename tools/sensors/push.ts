import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { checkBranch } from "../ci/branch.ts";
import { changes, head } from "./inputs.ts";
import { changedSpecs } from "./plan.ts";
import { readiness } from "./state.ts";

// Git passes a line for each pushed ref: local name, commit, name on GitHub, commit there. A deleted ref has no commit.
const updates = readFileSync(0, "utf8")
	.trim()
	.split("\n")
	.map((line) => line.split(" "))
	.filter(([, sha = ""]) => /[1-9a-f]/u.test(sha));
const commits = updates.map(([, sha]) => sha);
if (commits.length) {
	// CI refuses a pull request from any other branch, so say so before the long checks.
	for (const [, , name = ""] of updates) {
		if (name.startsWith("refs/heads/") && name !== "refs/heads/main") {
			checkBranch(name.slice("refs/heads/".length));
		}
	}
	const current = head();
	if (commits.some((sha) => sha !== current)) {
		throw new Error("Check out the exact commit before pushing it");
	}
	const dirty = () => execFileSync("git", ["status", "--porcelain", "-uall"], { encoding: "utf8" }).trim();
	if (dirty()) {
		throw new Error("Push from a clean checkout so verification covers the pushed tree");
	}
	// CI runs the full verification in parallel jobs. A push needs the static checks with unit
	// tests, plus the browser specs of changed components. A full local pass skips them. The specs
	// render components from source, so they need no build.
	if (readiness().code !== 0) {
		execFileSync("pnpm", ["run", "check"], { stdio: "inherit" });
		const browser = changedSpecs(changes());
		if (browser) {
			execFileSync("pnpm", ["exec", ...browser], { stdio: "inherit" });
		}
	}
	if (head() !== current || dirty()) {
		throw new Error("Checkout changed during verification");
	}
}
