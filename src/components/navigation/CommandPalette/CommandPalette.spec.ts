import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import CommandPalette from "./CommandPalette";

const orders = Array.from({ length: 24 }, (_, index) => ({
	id: `order-${String(index)}`,
	label: `Order #${String(1042 - index)}`,
	href: `/orders/${String(1042 - index)}`,
}));
const groups = [
	{ label: "Orders", items: orders },
	{ label: "Pages", items: [{ id: "products", label: "Products", href: "/products", keywords: ["stock"] }] },
];
const productsUrl = "https://fixture.test/products";
const palette = { id: "search", "aria-label": "Search", closeLabel: "Close", empty: "No results", groups };

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import CommandPalette from "./src/components/navigation/CommandPalette";
		render(h("div", { dir: ${JSON.stringify(dir)} }, h(CommandPalette, { ...${JSON.stringify(palette)}, shortcut: "k" })));`,
		colorScheme,
	);

// Answer the link with no content, so the page stays and the request shows that the link opened.
const follow = async (page: Page) => {
	await page.route(productsUrl, (route) => route.fulfill({ status: 204 }));
	return page.waitForRequest(productsUrl);
};

// The first result, which Enter in the field opens, stands out from the others while people type.
const look = (result: Locator) =>
	result.evaluate((element) => {
		const { backgroundColor, outlineStyle } = getComputedStyle(element);
		return `${backgroundColor} ${outlineStyle}`;
	});

test("Ctrl or ⌘ K opens a modal search where arrows move focus and Enter opens a result", async ({
	colorScheme,
	page,
}) => {
	await mount(page, colorScheme);
	await page.keyboard.press("ControlOrMeta+k");
	const dialog = page.getByRole("dialog", { name: "Search" });
	const field = dialog.getByRole("textbox", { name: "Search" });
	await checkFocus(field);
	const first = page.getByRole("link", { name: "Order #1042" });
	const last = page.getByRole("link", { name: "Products" });
	expect(await look(first)).not.toBe(await look(last));
	await page.keyboard.press("ArrowUp");
	await checkFocus(last);
	// The results scroll under a search field that stays in place.
	await expect(field).toBeInViewport({ ratio: 1 });
	expect(await dialog.evaluate((element) => element.scrollTop)).toBe(0);
	await page.keyboard.press("Home");
	await page.keyboard.press("ArrowDown");
	await checkFocus(first);
	await expect(page.getByRole("heading", { name: "Orders" })).toBeInViewport({ ratio: 1 });
	await page.keyboard.type("STOCK");
	await expect(field).toHaveValue("STOCK");
	await expect(dialog.getByRole("link")).toHaveCount(1);
	await expect(page.getByRole("list", { name: "Orders" })).toHaveCount(0);
	const opened = follow(page);
	await page.keyboard.press("Enter");
	await opened;
	await expect(dialog).toBeHidden();
	await page.keyboard.press("ControlOrMeta+k");
	await expect(field).toHaveValue("");
});

test("one result stands out at a time, and Enter opens the one under the pointer", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	await page.mouse.move(0, 0);
	await page.keyboard.press("ControlOrMeta+k");
	const field = page.getByRole("textbox", { name: "Search" });
	await expect(field).toBeFocused();
	const results = page.locator(".baui-command");
	const marked = async () => {
		const looks = await Promise.all((await results.all()).slice(0, 6).map(look));
		const plain = await look(results.last());
		return looks.flatMap((value, index) => (value === plain ? [] : [index]));
	};
	expect(await marked()).toEqual([0]);
	await results.nth(3).hover();
	await expect.poll(marked).toEqual([3]);
	// The arrow keys go on from the pointer, and the pointer takes over from the keys again.
	await page.keyboard.press("ArrowDown");
	await expect(results.nth(4)).toBeFocused();
	expect(await marked()).toEqual([4]);
	await results.nth(1).hover();
	await expect.poll(marked).toEqual([1]);
	await expect(field).toBeFocused();
	const url = "https://fixture.test/orders/1041";
	await page.route(url, (route) => route.fulfill({ status: 204 }));
	const opened = page.waitForRequest(url);
	await page.keyboard.press("Enter");
	await opened;
});

test("the palette fits a narrow screen in RTL and says when nothing matches", async ({ colorScheme, page }) => {
	await mount(page, colorScheme, "rtl");
	await page.keyboard.press("ControlOrMeta+k");
	const dialog = page.getByRole("dialog", { name: "Search" });
	const box = await bounds(dialog);
	const width = await page.evaluate(() => document.documentElement.clientWidth);
	expect(box.left).toBeGreaterThan(0);
	expect(box.right).toBeLessThan(width);
	const status = page.getByRole("status");
	const heading = page.getByRole("heading", { name: "Orders" });
	const result = page.getByRole("link", { name: "Order #1042" });
	await checkTarget(result, 44);
	// In RTL the heading and the results start at the right.
	expect((await bounds(heading)).right).toBeCloseTo((await bounds(result)).right, -1);
	expect((await bounds(status)).height).toBe(0);
	await page.keyboard.type("zzz");
	await expect(status).toHaveText("No results");
	await expect(status).toBeInViewport({ ratio: 1 });
	await page.keyboard.press("Escape");
	await expect(dialog).toBeHidden();
});

test("without scripts a show-modal button opens the palette and every result is a link", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	const view = h(
		"div",
		null,
		h(Button, { command: "show-modal", commandfor: "search" }, "Search"),
		h(CommandPalette, palette),
	);
	const products = "<!doctype html><html lang='en'><title>Products</title><main><h1>Products</h1></main></html>";
	// Axe runs on the page with scripts, so both pages show the server markup.
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		const trigger = browser.getByRole("button", { name: "Search" });
		const dialog = browser.getByRole("dialog", { name: "Search" });
		await activate(trigger, hasTouch);
		const close = dialog.getByRole("button", { name: "Close" });
		await checkTarget(close, 44);
		await activate(close, hasTouch);
		await expect(dialog).toBeHidden();
		await activate(trigger, hasTouch);
		await expect(dialog.getByRole("link")).toHaveCount(orders.length + 1);
		const result = dialog.getByRole("link", { name: "Products" });
		await result.scrollIntoViewIfNeeded();
		await browser.route(productsUrl, (route) => route.fulfill({ body: products, contentType: "text/html" }));
		await activate(result, hasTouch);
		await expect(browser).toHaveURL(productsUrl);
	}
});

test("results keep whole words and stay inside the palette at 200% text", async ({ colorScheme, page }) => {
	const items = [
		{ hint: "Open", href: "#order", icon: h("svg", { viewBox: "0 0 24 24" }), id: "order", label: "Notifications" },
	];
	const trigger = h(Button, { command: "show-modal", commandfor: "search" }, "Search");
	const view = h(CommandPalette, { ...palette, groups: [{ items, label: "Conversations" }] });
	await openUI(page, h("div", null, trigger, view), colorScheme);
	await enlarge(page, 375);
	await page.getByRole("button", { name: "Search" }).click();
	const results = page.locator(".baui-command-results");
	await expect(results).toBeVisible();
	expect(await brokenWords(results)).toEqual([]);
	await enlarge(page, 320);
	expect(await results.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
});

test("a dialog that closes inside the palette keeps the palette open and its search", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { Button, CommandPalette, Dialog } from "./src";
		const closed = () => { document.title = "Tips closed"; };
		const empty = h("div", null,
			h(Button, { command: "show-modal", commandfor: "tips" }, "Search tips"),
			h(Dialog, { "aria-label": "Search tips", id: "tips", onClose: closed }, "Try an order number."));
		render(h(CommandPalette, { "aria-label": "Search", closeLabel: "Close", empty, groups: [], id: "search", shortcut: "k" }));`,
		colorScheme,
	);
	await page.keyboard.press("ControlOrMeta+k");
	const field = page.getByRole("textbox", { name: "Search" });
	await field.fill("returns");
	await page.getByRole("button", { name: "Search tips" }).click();
	const tips = page.getByRole("dialog", { name: "Search tips" });
	await expect(tips).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(tips).toBeHidden();
	// Browsers send the event after the dialog has gone.
	await expect(page).toHaveTitle("Tips closed");
	await expect(field).toHaveValue("returns");
	await page.keyboard.press("Escape");
	await expect(field).toBeHidden();
	await page.keyboard.press("ControlOrMeta+k");
	await expect(field).toHaveValue("");
});

test("the app hears when the palette opens and what closes it", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { CommandPalette } from "./src";
		const onOpenChange = (...change) => { document.title = change.join(" "); };
		render(h(CommandPalette, { ...${JSON.stringify(palette)}, onOpenChange, shortcut: "k" }));`,
		colorScheme,
	);
	for (const [name, reason] of [
		["Close", "close"],
		["Search", "escape"],
	] as const) {
		await page.keyboard.press("ControlOrMeta+k");
		await expect(page).toHaveTitle("true");
		await page.getByRole("dialog").getByLabel(name, { exact: true }).last().focus();
		await page.keyboard.press(reason === "close" ? "Enter" : "Escape");
		await expect(page).toHaveTitle(`false ${reason}`);
	}
});
