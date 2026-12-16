import { existsSync, globSync } from "node:fs";
import { basename } from "node:path";

import type { Command } from "./run.ts";

const needsFull = (path: string) => !/^(?:src|tests|e2e)\//u.test(path) || !existsSync(path);
const unitFile = (path: string) => /^(?:src|tests)\/.*\.tsx?$/u.test(path);

export const unit = (paths: string[]): Command => {
	const related = new Set(
		paths.filter(unitFile).map((path) => path.replace(/\.(?:spec\.ts|stories\.tsx)$/u, ".test.tsx")),
	);
	if (!related.size || paths.some(needsFull) || paths.includes("tests/setup.ts")) {
		return ["vitest", "run", "--reporter=minimal"];
	}
	return ["vitest", "related", "--run", "--no-passWithNoTests", "--reporter=minimal", ...related];
};

const linters = (paths: string[], watching: boolean) => {
	const checks: Command[] = [["node", "tools/check.ts"]];
	const scripts = paths.filter((p) => existsSync(p) && /\.[jt]sx?$/u.test(p));
	const styles = paths.filter((p) => existsSync(p) && !p.startsWith("ref/") && p.endsWith(".css"));
	if (scripts.length) {
		checks.push(["oxlint", "--jsx-a11y-plugin", "--deny-warnings", "--", ...scripts]);
	}
	if (styles.length) {
		checks.push(["stylelint", "--max-warnings", "0", "--", ...styles]);
	}
	if (!watching && scripts.length) {
		checks.push(["eslint", "--max-warnings", "0", "--", ...scripts]);
	}
	return checks;
};

export const fast = (paths: string[], watching = false) => {
	const checks = linters(paths, watching);
	if (paths.some((p) => p.startsWith("src/"))) {
		checks.push(["node", "tools/architecture/check.ts"]);
	}
	checks.push([
		"tsc",
		"--noEmit",
		"--incremental",
		"--tsBuildInfoFile",
		`reports/sensors/${watching ? "watch" : "check"}.tsbuildinfo`,
	]);
	if (!watching || paths.some(unitFile) || paths.some(needsFull)) {
		checks.push(unit(paths));
	}
	return [checks];
};

// Before a push, run the browser specs of changed components and changed e2e specs in every
// profile. CI runs the full matrix, and shared inputs such as tokens are left to it.
export const changedSpecs = (paths: string[]): Command | undefined => {
	const specs = new Set<string>();
	for (const path of paths) {
		const folder = /^(?<dir>src\/components\/[^/]+\/(?<name>[^/]+))\//u.exec(path)?.groups;
		const spec = folder ? `${String(folder["dir"])}/${String(folder["name"])}.spec.ts` : path;
		if (spec.endsWith(".spec.ts") && existsSync(spec)) {
			specs.add(spec);
		}
	}
	if (!specs.size) {
		return undefined;
	}
	return ["playwright", "test", ...[...specs].sort().map((spec) => `${spec.replaceAll(".", "\\.")}$`)];
};

const findSpec = (name: string) => {
	if (!/^[\w/-]+$/u.test(name)) {
		throw new Error("Pass a component name or source path without extension");
	}
	const matches = globSync(["e2e/**/*.spec.ts", "src/components/*/*/*.spec.ts"])
		.map((path) => path.slice(0, -".spec.ts".length))
		.filter((stem) => stem === name || stem.replace(/^(?:src|e2e)\//u, "") === name || basename(stem) === name);
	const stem = matches[0];
	if (stem === undefined || matches.length > 1) {
		throw new Error(
			`Expected one e2e spec for ${name}, found ${String(matches.length)}. Use the full path without .spec.ts.`,
		);
	}
	return stem;
};

export const component = (name: string, profile?: string): Command[][] => {
	const stem = findSpec(name);
	const colocated = stem.startsWith("src/");
	const tests = colocated
		? globSync(`${stem}.test.tsx`)
		: globSync(`${stem.replace(/^e2e\//u, "tests/")}.test.{ts,tsx}`);
	const browser: Command = ["playwright", "test", `${stem}\\.spec\\.ts$`];
	if (profile !== undefined) {
		browser.push(`--project=${profile}`);
	}
	const stages: Command[][] = [[["pnpm", "run", "build"]], [browser]];
	if (tests.length) {
		stages[0]?.push(["vitest", "run", ...tests]);
	} else if (colocated || existsSync(`${stem.replace(/^e2e\//u, "src/")}.tsx`)) {
		throw new Error(`Missing unit tests for ${name}`);
	}
	return stages;
};
