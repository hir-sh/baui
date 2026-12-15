import { spawnSync } from "node:child_process";
import { join } from "node:path";

import { AxeBuilder } from "@axe-core/playwright";
import { type Browser, chromium } from "@playwright/test";
import { preview } from "vite";

import { childEnv } from "./app.ts";

export const viewports = [
	{ name: "desktop", width: 1440, height: 900 },
	{ name: "phone", width: 390, height: 844 },
] as const;

const errorLines = (output: string) =>
	output
		.split("\n")
		.filter((line) => /error/iu.test(line))
		.slice(0, 20);

const run = (cwd: string, ...args: string[]) => {
	const result = spawnSync("npx", ["--no-install", ...args], {
		cwd,
		encoding: "utf8",
		env: childEnv(),
		timeout: 5 * 60 * 1000,
	});
	return { ok: result.status === 0, output: `${result.stdout}\n${result.stderr}` };
};

// Type errors fail the app's build script. Bundle anyway so a reviewer can still see the screen.
export const buildApp = (cwd: string) => {
	const types = run(cwd, "tsc", "--noEmit");
	const bundle = run(cwd, "vite", "build", "--logLevel", "error");
	return {
		ok: types.ok && bundle.ok,
		bundled: bundle.ok,
		typeErrors: [...types.output.matchAll(/error TS\d+/gu)].length,
		errors: errorLines(`${types.output}\n${bundle.output}`),
	};
};

const capture = async (browser: Browser, url: string, out: string, viewport: (typeof viewports)[number]) => {
	const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
	const page = await context.newPage();
	const errors: string[] = [];
	page.on("pageerror", (error) => errors.push(String(error)));
	page.on("console", (message) => {
		if (message.type() === "error") {
			errors.push(message.text());
		}
	});
	await page.goto(url, { waitUntil: "networkidle" });
	const path = join(out, `${viewport.name}.png`);
	await page.screenshot({ path, fullPage: true });
	const overflow = await page.evaluate(
		() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
	);
	const height = await page.evaluate(() => document.documentElement.scrollHeight);
	const axe = await new AxeBuilder({ page }).analyze();
	await context.close();
	return {
		viewport: viewport.name,
		path,
		overflow,
		height,
		errors,
		axe: axe.violations.map((violation) => ({
			id: violation.id,
			impact: violation.impact ?? "unknown",
			nodes: violation.nodes.length,
		})),
	};
};

// Serve the built app and record what a reviewer would see at desktop and phone widths.
export const inspectApp = async (cwd: string, out: string) => {
	const server = await preview({
		root: cwd,
		configFile: false,
		logLevel: "silent",
		preview: { port: 0, host: "127.0.0.1", strictPort: false },
	});
	const url = server.resolvedUrls?.local[0];
	const browser = await chromium.launch();
	try {
		if (url === undefined) {
			throw new Error("Preview server has no URL");
		}
		const shots = [];
		for (const viewport of viewports) {
			shots.push(await capture(browser, url, out, viewport));
		}
		return shots;
	} finally {
		await browser.close();
		await server.close();
	}
};
