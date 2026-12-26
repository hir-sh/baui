import process from "node:process";

import { countChanges } from "./tools/ci/changes.ts";
import { shard } from "./tools/ci/shard.ts";
import { workers } from "./tools/parallel.ts";

// Same options on every machine. Only the worker count grows with the cores.
// CI sets MUTATION_SHARD to split the files over parallel jobs. Every other run mutates them all.
export default {
	mutate: shard(
		[
			"src/**/*.{ts,tsx}",
			"!src/components/*/*/*.test.tsx",
			"!src/components/*/*/*.spec.ts",
			"!src/components/*/*/*.stories.tsx",
			"tools/policy.ts",
			"tools/bump.ts",
			"tools/version.ts",
			"tools/agents/{metrics,report,transcript}.ts",
			"tools/architecture/chevrons.ts",
			"tools/visual/{behavior,corners,families,references,spacing,tints}.ts",
			"tools/catalog/{examples,init,kit,lookup,mcp}.js",
			"tools/catalog/check/*.js",
			"tools/ci/{changes,shard}.ts",
			"tools/docs/{examples,readme}.ts",
		],
		process.env.MUTATION_SHARD,
		undefined,
		countChanges,
	),
	ignorePatterns: ["ref", "coverage", "dist", "reports", "test-results", "playwright-report"],
	testRunner: "vitest",
	coverageAnalysis: "perTest",
	checkers: ["typescript"],
	plugins: [
		"./node_modules/@stryker-mutator/typescript-checker/dist/src/index.js",
		"./node_modules/@stryker-mutator/vitest-runner/dist/src/index.js",
	],
	allowEmpty: false,
	concurrency: workers(3, 0.5),
	reporters: ["clear-text", "html", "json"],
	thresholds: { high: 95, low: 90, break: 90 },
};
