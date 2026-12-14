import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		include: ["tests/**/*.test.{ts,tsx}"],
		environment: "jsdom",
		setupFiles: ["tests/setup.ts"],
		allowOnly: false,
		passWithNoTests: false,
		restoreMocks: true,
		coverage: {
			provider: "v8",
			include: ["src/**/*.{ts,tsx}", "tools/policy.ts", "tools/version.ts"],
			exclude: ["**/*.d.ts"],
			reporter: ["text", "json-summary", "html", "lcov"],
			thresholds: { 100: true, perFile: true },
		},
	},
});
