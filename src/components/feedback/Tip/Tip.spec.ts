import { settle } from "@e2e/bounds";
import { checkAnchored, checkFocus } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Locator, Page } from "@playwright/test";

const mount = (page: Page, colorScheme: string | null | undefined, dir = "ltr") =>
	mountUI(
		page,
		`import { useState } from "react";
		import { Button, Dialog, Icon, IconButton, Link, Menu, MenuItem } from "./src";
		const mark = h(Icon, null, h("path", { d: "M5 12h14" }));
		const App = () => {
			const [count, setCount] = useState(0);
			const [open, setOpen] = useState(false);
			return h("div", { dir: "${dir}", style: { display: "flex", flexWrap: "wrap", gap: 8, paddingBlock: "5rem" } },
				h(IconButton, { "aria-label": "Search", onClick: () => setCount(count + 1), tip: "Search" }, mark),
				h(IconButton, { "aria-label": "More", popoverTarget: "more", tip: "More for this order" }, mark),
				h(Menu, { "aria-label": "More", id: "more" }, h(MenuItem, null, "Print")),
				h(Button, { onClick: () => setOpen(true), tip: "Asks once more" }, "Delete"),
				h(Dialog, { "aria-label": "Delete", modal: true, onOpenChange: setOpen, open }, h(Button, { onClick: () => setOpen(false) }, "Keep")),
				h(Link, { href: "#all", tip: "Of the last two years", variant: "quiet" }, "All orders"),
				h("output", null, String(count)));
		};
		render(h(App));`,
		colorScheme,
	);

const parts = (page: Page) => ({
	button: (name: string) => page.getByRole("button", { exact: true, name }),
	link: page.getByRole("link", { name: "All orders" }),
	// The role finds only tips that show, and the one before for as long as it fades.
	tip: (text: string | RegExp = "") => page.getByRole("tooltip").filter({ hasText: text }),
});

test("a tip shows beside its control on hover and on keyboard focus, and Escape hides it", async ({
	colorScheme,
	page,
}) => {
	for (const dir of ["ltr", "rtl"]) {
		await mount(page, colorScheme, dir);
		const { button, link, tip } = parts(page);
		for (const [control, text] of [
			[button("Search"), "Search"],
			[button("Delete"), "Asks once more"],
			[link, "Of the last two years"],
		] as const) {
			await control.hover();
			await expect(tip()).toHaveCount(1);
			await checkAnchored(tip(text), control, false, tip(text).locator("> span"));
		}
		await page.getByRole("heading").hover();
		await expect(tip()).toHaveCount(0);
		await page.keyboard.press("Tab");
		await checkFocus(button("Search"));
		await expect(tip()).toHaveText("Search");
		await checkState(page);
		await page.keyboard.press("Escape");
		await expect(tip()).toHaveCount(0);
		await expect(button("Search")).toBeFocused();
	}
});

test("the mouse can move onto a tip", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const { button, tip } = parts(page);
	await button("Delete").hover();
	await tip().locator("> span").hover();
	await expect(tip()).toBeVisible();
	await page.getByRole("heading").hover();
	await expect(tip()).toHaveCount(0);
});

test("a tip makes room for a menu or dialog and stays away when the focus returns", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const { button, tip } = parts(page);
	for (const [name, text, inside] of [
		["More", "More for this order", page.getByRole("menuitem", { name: "Print" })],
		["Delete", "Asks once more", button("Keep")],
	] as const) {
		await button(name).focus();
		await page.keyboard.press("Shift+Tab");
		await page.keyboard.press("Tab");
		await expect(button(name)).toBeFocused();
		await expect(tip(text)).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(inside).toBeFocused();
		await expect(tip()).toHaveCount(0);
		await page.keyboard.press("Escape");
		await expect(inside).toBeHidden();
		await expect(button(name)).toBeFocused();
		await expect(tip()).toHaveCount(0);
	}
});

// Playwright sends no long press, so the finger's events come one by one.
const finger = (control: Locator, type: string) =>
	control.dispatchEvent(type, { bubbles: true, isPrimary: true, pointerType: "touch" });

test("a tip shows on the first control after a sidebar", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { IconButton, Sidebar, SidebarLink } from "./src";
		render(h("div", null, h(Sidebar, { "aria-label": "Shop", closeLabel: "Close", menuLabel: "Menu" },
			h(SidebarLink, { href: "#home" }, "Home")), h(IconButton, { "aria-label": "Search", tip: "Search" }, "S")));`,
		colorScheme,
	);
	await page.setViewportSize({ height: 800, width: 1280 });
	await page.getByRole("link", { name: "Home" }).focus();
	await page.keyboard.press("Tab");
	await expect(parts(page).button("Search")).toBeFocused();
	await expect(parts(page).tip("Search")).toBeVisible();
});

test("a tap runs the button, and a finger that rests on it shows the tip instead", async ({ colorScheme, page }) => {
	await mount(page, colorScheme);
	const { button, tip } = parts(page);
	const search = button("Search");
	const count = page.getByRole("status");
	await finger(search, "pointerdown");
	await finger(search, "pointerup");
	await search.dispatchEvent("click", { detail: 1 });
	await expect(count).toHaveText("1");
	await expect(tip()).toHaveCount(0);
	await finger(search, "pointerdown");
	await expect(tip()).toHaveText("Search");
	await finger(search, "pointerup");
	await search.dispatchEvent("click", { detail: 1 });
	await expect(tip()).toHaveCount(0);
	await expect(count).toHaveText("1");
});

test("an open tip leaves the look of the button before it alone", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { IconButton } from "./src";
		render(h("div", { style: { display: "flex", gap: 8, paddingBlock: "5rem" } },
			h(IconButton, { "aria-label": "Print" }, "P"), h(IconButton, { "aria-label": "Share", tip: "Share" }, "S")));`,
		colorScheme,
	);
	const { button, tip } = parts(page);
	const fill = () => button("Print").evaluate((node) => getComputedStyle(node).backgroundColor);
	const rest = await fill();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(tip()).toBeVisible();
	await settle(page);
	expect(await fill()).toBe(rest);
});
