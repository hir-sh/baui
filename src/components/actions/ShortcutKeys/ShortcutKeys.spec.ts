import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Menu from "@/components/actions/Menu";
import MenuItem from "@/components/actions/MenuItem";
import MenuLink from "@/components/actions/MenuLink";

const view = (dir: string) =>
	h(
		"div",
		{ dir },
		h("button", { popoverTarget: "account", type: "button" }, "Account"),
		h(
			Menu,
			{ "aria-label": "Account", id: "account" },
			h(MenuLink, { "aria-keyshortcuts": "Control+,", href: "#settings", shortcut: "Ctrl ," }, "Settings"),
			h(MenuItem, { "aria-keyshortcuts": "Control+P", shortcut: "Ctrl P" }, "Print the slip"),
		),
	);

// Room between the keys and the end of their row, or "hidden" on a touch screen, which has no keys to press.
const roomAfterKeys = async (row: Locator, dir: string) => {
	const keys = row.locator("kbd");
	if (!(await keys.isVisible())) {
		return "hidden";
	}
	return Math.round(Math.abs(inline(await bounds(row), dir).end - inline(await bounds(keys), dir).end));
};
const canHover = (page: Page) => page.evaluate(() => matchMedia("(hover: hover)").matches);

test("keys stand at the end of an item, except on touch and narrow screens", async ({ colorScheme, page }) => {
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, view(dir), colorScheme);
		await page.setViewportSize({ height: 800, width: 640 });
		await page.getByRole("button", { name: "Account" }).click();
		const expected = new Map<boolean, number | string>([
			[true, 16],
			[false, "hidden"],
		]);
		for (const row of await page.getByRole("menuitem").all()) {
			await page.setViewportSize({ height: 800, width: 640 });
			expect(await roomAfterKeys(row, dir), dir).toBe(expected.get(await canHover(page)));
			await page.setViewportSize({ height: 800, width: 320 });
			expect((await bounds(row.locator(".baui-menu-keys"))).width).toBe(0);
		}
	}
});

test("a check stands at the end of its item, also where the keys leave", async ({ colorScheme, page }) => {
	const pinned = h(MenuItem, { "aria-keyshortcuts": "Control+D", checked: true, shortcut: "Ctrl D" }, "Pinned");
	const opener = h("button", { popoverTarget: "note", type: "button" }, "Note");
	for (const dir of ["ltr", "rtl"]) {
		await openUI(
			page,
			h("div", { dir }, opener, h(Menu, { "aria-label": "Note", id: "note" }, pinned)),
			colorScheme,
		);
		await page.getByRole("button", { name: "Note" }).click();
		const row = page.getByRole("menuitemcheckbox", { name: "Pinned" });
		const [item, check] = [row, row.locator(".baui-menu-check")];
		const room = Math.abs(inline(await bounds(item), dir).end - inline(await bounds(check), dir).end);
		expect(Math.round(room), dir).toBeLessThanOrEqual(16);
	}
});

test("an item with keys keeps whole words at 200% text", async ({ colorScheme, page }) => {
	await openUI(page, view("ltr"), colorScheme);
	await enlarge(page, 320);
	await page.getByRole("button", { name: "Account" }).click();
	const menu = page.getByRole("menu", { name: "Account" });
	await expect(menu).toBeInViewport();
	expect(await brokenWords(menu)).toEqual([]);
});
