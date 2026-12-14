import { availableParallelism } from "node:os";

import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: { tsconfigPaths: true },
	test: {
		include: ["tests/**/*.test.{ts,tsx}", "src/components/*/*/*.test.tsx"],
		maxWorkers: Math.min(3, availableParallelism()),
		environment: "jsdom",
		setupFiles: ["tests/setup.ts"],
		allowOnly: false,
		passWithNoTests: false,
		restoreMocks: true,
		coverage: {
			provider: "v8",
			include: ["src/**/*.{ts,tsx}", "tools/policy.ts", "tools/version.ts"],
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
