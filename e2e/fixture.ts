import { fileURLToPath } from "node:url";

import { AxeBuilder } from "@axe-core/playwright";
import { type BrowserContext, expect, type Page, test as base } from "@playwright/test";

import { settle } from "./bounds.ts";
import { scriptless } from "./ui.ts";

// Give axe and the page the same origin for stylesheet reads, without a server.
export const openFixture = async (page: Page, html: URL, assets: URL[]) => {
	const origin = "https://fixture.test";
	await page.route("**/*", (route) => route.abort());
	for (const file of [html, ...assets]) {
		await page.route(origin + file.pathname, (route) => route.fulfill({ path: fileURLToPath(file) }));
	}
	await page.goto(origin + html.pathname);
};

const collectErrors = (context: BrowserContext) => {
	const errors: string[] = [];
	context.on("weberror", (event) => errors.push(String(event.error())));
	context.on("console", (message) => {
		const text = message.text();
		const hydrationWarning =
			message.type() === "warning" && /hydrat|did not match|server.rendered html/iu.test(text);
		if (message.type() === "error" || hydrationWarning) {
			errors.push(`${message.type()}: ${text}`);
		}
	});
	return errors;
};

const checkOverflow = async (page: Page) => {
	const overflow = await page.evaluate(() => {
		const root = document.documentElement;
		return root.scrollWidth - root.clientWidth;
	});
	expect(overflow, "Horizontal page overflow in pixels").toBeLessThanOrEqual(0);
};

export const checkState = async (page: Page) => {
	await settle(page);
	// WebKit still shows a middle step of a fade for up to two frames after its end. Axe would read that color.
	await page.evaluate(
		() =>
			new Promise((done) => {
				requestAnimationFrame(() => requestAnimationFrame(done));
			}),
	);
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations).toEqual([]);
	await checkOverflow(page);
};

const test = base.extend<{ noScripts: Page }>({
	page: async ({ page }, provide) => {
		const errors = collectErrors(page.context());
		await provide(page);
		expect(errors, "Browser errors").toEqual([]);
	},
	noScripts: async ({ browser }, provide) => {
		const context = await browser.newContext({ javaScriptEnabled: false });
		try {
			const errors = collectErrors(context);
			const page = await context.newPage();
			scriptless.add(page);
			await provide(page);
			// Axe needs script events. Run it on the paired, script-enabled page.
			await checkOverflow(page);
			expect(errors, "Browser errors without scripts").toEqual([]);
		} finally {
			await context.close();
		}
	},
});

test.afterEach(async ({ page }) => {
	await checkState(page);
});

export { expect, test };
