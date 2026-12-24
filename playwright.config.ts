import { defineConfig } from "@playwright/test";

import { shard } from "./tools/ci/shard.ts";
import { workers } from "./tools/parallel.ts";

export default defineConfig({
	// CI sets BROWSER_SHARD to split the spec files over parallel jobs. Each job runs its files in all profiles.
	testMatch: shard(["e2e/**/*.spec.ts", "src/components/*/*/*.spec.ts"], process.env["BROWSER_SHARD"]),
	forbidOnly: true,
	retries: 0,
	workers: workers(3, 0.5),
	reporter: [
		["./e2e/browser-report.ts"],
		["list"],
		["html", { open: "never" }],
		["json", { outputFile: "reports/browser/results.json" }],
	],
	updateSnapshots: "none",
	expect: {
		toHaveScreenshot: {
			pathTemplate: "{testDir}/e2e/snapshots/{testFileName}-snapshots/{projectName}/{arg}{ext}",
			animations: "disabled",
			scale: "css",
			threshold: 0,
			maxDiffPixels: 0,
		},
	},
	use: { trace: "retain-on-failure", screenshot: "only-on-failure" },
	projects: [
		{
			name: "narrow",
			use: {
				browserName: "chromium",
				viewport: { width: 320, height: 640 },
				reducedMotion: "reduce",
			},
		},
		{
			name: "phone",
			use: {
				browserName: "webkit",
				viewport: { width: 375, height: 667 },
				hasTouch: true,
				isMobile: true,
			},
		},
		{
			name: "phone-dark",
			use: {
				browserName: "chromium",
				viewport: { width: 390, height: 844 },
				hasTouch: true,
				isMobile: true,
				colorScheme: "dark",
			},
		},
		{
			name: "tablet",
			use: { browserName: "webkit", viewport: { width: 768, height: 1024 }, colorScheme: "dark" },
		},
		{ name: "laptop", use: { browserName: "firefox", viewport: { width: 1024, height: 768 } } },
		{ name: "desktop", use: { browserName: "chromium", viewport: { width: 1440, height: 960 } } },
		{ name: "contrast", use: { browserName: "chromium", forcedColors: "active" } },
	],
});
