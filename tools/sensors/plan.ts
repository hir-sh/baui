import { existsSync, globSync } from "node:fs";
import { basename } from "node:path";

import type { Command } from "./run.ts";

const needsFull = (path: string) => !/^(?:src|tests|e2e)\//u.test(path) || !existsSync(path);
const unitFile = (path: string) => /^(?:src|tests)\/.*\.tsx?$/u.test(path);

export const unit = (paths: string[]): Command => {
	const related = paths.filter(unitFile);
	if (!related.length || paths.some(needsFull) || paths.includes("tests/setup.ts")) {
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

export const component = (name: string, profile?: string): Command[][] => {
	if (!/^[\w/-]+$/u.test(name)) {
		throw new Error("Pass a component name or source path without extension");
	}
	const specs = globSync("e2e/**/*.spec.ts").filter((path) => {
		const part = path.slice(4, -8);
		return part === name || basename(part) === name;
	});
	const spec = specs[0];
	if (spec === undefined || specs.length > 1) {
		throw new Error(
			`Expected one e2e spec for ${name}, found ${String(specs.length)}. Use the full path relative to e2e.`,
		);
	}
	const path = spec.slice(4, -8);
	const tests = globSync(`tests/${path}.test.{ts,tsx}`);
	const browser: Command = ["playwright", "test", `${spec.replaceAll(".", "\\.")}$`];
	if (profile !== undefined) {
		browser.push(`--project=${profile}`);
	}
	const stages: Command[][] = [[["npm", "run", "build"]], [browser]];
	if (tests.length) {
		stages[0]?.push(["vitest", "run", ...tests]);
	} else if (existsSync(`src/${path}.tsx`)) {
		throw new Error(`Missing unit tests for ${name}`);
	}
	return stages;
};
