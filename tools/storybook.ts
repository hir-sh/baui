import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { type Browser, chromium, type Page } from "@playwright/test";
import { preview } from "vite";

import { checkTogether } from "./docs/together.ts";
import { inspectApi } from "./package/api.ts";
import { inLanes, workers } from "./parallel.ts";
import { checkRows, isComponent, storyId, storyPaths } from "./storybookCoverage.ts";
import { review } from "./visual/review.ts";

type Catalog = ReturnType<typeof inspectApi>["catalog"];

const check = async (page: Page, url: string, component: Catalog["exports"][number], catalog: Catalog) => {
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

const controls = async (browser: Browser, base: string, ids: Map<string, string>) => {
	// Read declarations independently of the JSON used by the stories.
	const { catalog } = inspectApi(resolve("dist"), resolve("dist/index.d.ts"));
	const components = catalog.exports.filter(isComponent);
	const counts = await inLanes(workers(1, 0.25), components, async () => {
		const page = await browser.newPage();
		page.setDefaultTimeout(10000);
		return async (component) => {
			const id = ids.get(component.name);
			if (id === undefined) {
				throw new Error(`Missing story path for ${component.name} in src/index.ts`);
			}
			try {
				return await check(page, `${base}?path=/story/${id}`, component, catalog);
			} catch (error) {
				throw new Error(`Check ${component.name} in Storybook (${id})`, { cause: error });
			}
		};
	});
	const count = counts.reduce((sum, rows) => sum + rows, 0);
	process.stdout.write(`Verified ${String(components.length)} previews and ${String(count)} prop rows.\n`);
};

const run = async (base: string) => {
	const response = await fetch(`${base}index.json`);
	const index: unknown = await response.json();
	const paths = storyPaths(readFileSync("src/index.ts", "utf8"));
	const browser = await chromium.launch();
	try {
		const stories = Array.from(paths, ([name, path]) => ({
			name,
			id: storyId(index, path),
			translated: storyId(index, path, "Translated"),
		}));
		const focused = process.argv[2] === "--visual";
		if (!focused) {
			await controls(browser, base, new Map(stories.map(({ id, name }) => [name, id])));
		}
		// Review opens a fresh context per story, so no state carries over between stories.
		const open = async () => (await browser.newContext({ reducedMotion: "reduce" })).newPage();
		if (!focused) {
			const together = storyId(index, "src/components/layout/Shell/Shell.stories.tsx", "AllComponents");
			await checkTogether(await open(), `${base}iframe.html?viewMode=story&id=${together}`, [...paths.keys()]);
		}
		await review(open, base, stories, focused ? process.argv.slice(3) : undefined);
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
