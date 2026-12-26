import { availableParallelism } from "node:os";

import { defineConfig } from "vitest/config";

import { workers } from "./tools/parallel.ts";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		include: ["tests/**/*.test.{ts,tsx}", "src/components/*/*/*.test.tsx"],
		maxWorkers: workers(Math.min(3, availableParallelism()), 0.5),
		environment: "jsdom",
		setupFiles: ["tests/setup.ts"],
		allowOnly: false,
		passWithNoTests: false,
		restoreMocks: true,
		coverage: {
			provider: "v8",
			include: [
				"src/**/*.{ts,tsx}",
				"tools/policy.ts",
				"tools/bump.ts",
				"tools/version.ts",
				"tools/ci/{changes,shard}.ts",
				"tools/docs/{examples,readme}.ts",
				"tools/agents/{metrics,report,transcript}.ts",
				"tools/architecture/chevrons.ts",
				"tools/visual/{behavior,corners,families,references,spacing,tints}.ts",
				"tools/catalog/{examples,init,kit,lookup,mcp}.js",
				"tools/catalog/check/*.js",
			],
			exclude: [
				"**/*.d.ts",
				"src/components/*/*/*.test.tsx",
				"src/components/*/*/*.spec.ts",
				"src/components/*/*/*.stories.tsx",
			],
			reporter: ["text", "json-summary", "html", "lcov"],
			thresholds: { 100: true, perFile: true },
		},
	},
});
