import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

import { head } from "./inputs.ts";
import { readiness } from "./state.ts";

const updates = readFileSync(0, "utf8").trim().split("\n");
const commits = updates.map((line) => line.split(" ")[1]).filter((sha) => sha !== undefined && !/^0+$/u.test(sha));
if (commits.length) {
	const current = head();
	if (commits.some((sha) => sha !== current)) {
		throw new Error("Check out the exact commit before pushing it");
	}
	const dirty = () => execFileSync("git", ["status", "--porcelain", "-uall"], { encoding: "utf8" }).trim();
	if (dirty()) {
		throw new Error("Push from a clean checkout so verification covers the pushed tree");
	}
	if (readiness().code !== 0) {
		execFileSync("pnpm", ["run", "verify"], { stdio: "inherit" });
	}
	if (head() !== current || dirty()) {
		throw new Error("Checkout changed during verification");
	}
}
