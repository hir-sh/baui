import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { chromium, type Page } from "@playwright/test";
import { preview } from "vite";

import { inspectApi } from "./package/api.ts";
import { checkRows, storyId, storyPaths } from "./storybookCoverage.ts";

// Read the built declarations independently of the JSON used by the stories.
const { catalog } = inspectApi(resolve("dist"), resolve("dist/index.d.ts"));
const components = catalog.exports.filter((entry) => entry.runtime && entry.name !== "tokens");

const check = async (page: Page, url: string, component: (typeof components)[number]) => {
	const { name, native, properties } = component;
	// Apply a prop from outside the example so a static preview cannot pass.
	await page.goto(`${url}&args=className:story-probe`);
	const frame = page.frameLocator("#storybook-preview-iframe");
	await frame.locator("#storybook-root .story-probe").first().waitFor({ state: "attached" });
	const cells = page.locator(".docblock-argstable tbody tr:not([title]) td:first-child > span");
	await cells.first().waitFor();
	const rows = await cells.evaluateAll((nodes) =>
		nodes.map((node) => ({
			name: node.textContent,
			editable: Boolean(node.closest("tr")?.querySelector("td:last-child :is(button, input, textarea, select)")),
		})),
	);
	return checkRows(
		name,
		properties.map((prop) => prop.name),
		native.map((index) => catalog.definitions[index]?.name),
		rows,
	);
};

const run = async (base: string) => {
	const response = await fetch(`${base}index.json`);
	const index: unknown = await response.json();
	const paths = storyPaths(readFileSync("src/index.ts", "utf8"));
	const stories = components.map((component) => {
		const path = paths.get(component.name);
		if (path === undefined) {
			throw new Error(`Missing story path for ${component.name} in src/index.ts`);
		}
		return { component, id: storyId(index, path) };
	});
	const browser = await chromium.launch();
	try {
		const page = await browser.newPage();
		page.setDefaultTimeout(10000);
		let count = 0;
		for (const { component, id } of stories) {
			const url = `${base}?path=/story/${id}`;
			try {
				count += await check(page, url, component);
			} catch (error) {
				throw new Error(`Check ${component.name} in Storybook (${id})`, { cause: error });
			}
		}
		process.stdout.write(`Verified ${String(components.length)} previews and ${String(count)} prop rows.\n`);
	} finally {
		await browser.close();
	}
};

const server = await preview({
	configFile: false,
	build: { outDir: "reports/storybook" },
	preview: { host: "127.0.0.1", port: 0 },
});
try {
	const url = server.resolvedUrls?.local[0];
	if (url === undefined) {
		throw new Error("Storybook preview did not start");
	}
	await run(url);
} finally {
	await server.close();
}
