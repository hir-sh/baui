import { globSync } from "node:fs";

import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Page } from "@playwright/test";

const files = globSync("*.tsx", { cwd: "kit/examples" }).map((file) => file.replace(".tsx", ""));

// The addresses in the examples lead to files of the app that copies them.
const mountExamples = async (page: Page, file: string, colorScheme: string | null | undefined) => {
	await page.route(/\/(?:photos|media)\//u, (route) => route.fulfill({ status: 200, body: "" }));
	await mountUI(
		page,
		`import { Shell, Stack, Theme } from "./src";
		import * as examples from "./kit/examples/${file}";
		const mode = ${JSON.stringify(colorScheme === "dark" ? "dark" : "light")};
		const all = Object.entries(examples).filter(([name]) => name !== "ThemeExample");
		const host = document.createElement("div");
		document.querySelector("main").replaceWith(host);
		const parts = all.map(([name, Example]) => h("div", { id: name, key: name }, h(Example)));
		const main = h("main", null, h("h1", { className: "baui-sr" }, "Examples"), h(Stack, { gap: "xl" }, parts));
		createRoot(host).render(h(Theme, { lang: "en", mode }, h(Shell, null, main)));`,
		colorScheme,
	);
	await expect(page.locator("[id$=Example]").first()).toBeVisible();
};

for (const file of files) {
	// Every example stands in the page as an agent copies it. The fixture runs axe and measures the overflow.
	test(`the ${file} examples stand on a page`, async ({ colorScheme, page }) => {
		await mountExamples(page, file, colorScheme);
		const empty = await page
			.locator("[id$=Example]")
			.evaluateAll((all) => all.filter((node) => node.getBoundingClientRect().height < 8).map(({ id }) => id));
		expect(empty).toEqual([]);
	});
}
