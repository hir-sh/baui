import { settle } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h, type ReactElement } from "react";

import Menu from "@/components/actions/Menu";
import MenuLink from "@/components/actions/MenuLink";

import MenuItem from "./MenuItem";

// A button and the menu that it opens.
const inMenu = (name: string, ...items: readonly ReactElement[]) =>
	h(
		"div",
		null,
		h("button", { "aria-haspopup": "menu", popoverTarget: "menu", type: "button" }, name),
		h(Menu, { "aria-label": name, id: "menu" }, ...items),
	);

test("menu items keep long labels and checks inside the menu", async ({ colorScheme, page }) => {
	const label = "إظهار الطلبات المؤرشفة والطلبات الملغاة في القائمة";
	const view = h(
		"div",
		{ dir: "rtl", lang: "ar" },
		h("button", { "aria-haspopup": "menu", popoverTarget: "view", type: "button" }, "عرض"),
		h(
			Menu,
			{ id: "view", "aria-label": "عرض" },
			h(MenuItem, { checked: true }, label),
			h(MenuItem, { checked: false }, "تصدير"),
			h(MenuItem, { disabled: true }, "حذف"),
		),
	);
	await openUI(page, view, colorScheme);
	await page.getByRole("button").click();
	const menu = page.getByRole("menu");
	const checked = menu.getByRole("menuitemcheckbox", { name: label });
	await expect(checked).toBeChecked();
	await expect(menu).toBeInViewport({ ratio: 1 });
	const check = checked.locator("svg");
	await expect(check).toBeVisible();
	const [item, mark] = await Promise.all([checked.boundingBox(), check.boundingBox()]);
	expect(mark && item && mark.x >= item.x && mark.x + mark.width <= item.x + item.width).toBe(true);
	await expect(menu.getByRole("menuitemcheckbox", { name: "تصدير" }).locator("svg")).toBeHidden();
	await expect(menu.getByRole("menuitem", { name: "حذف" })).toBeDisabled();
	await page.keyboard.press("Tab");
	await checkFocus(checked);
});

test("a menu keeps whole words at 200% text", async ({ colorScheme, page }) => {
	await openUI(page, inMenu("More", h(MenuItem, { checked: true }, "Duplicate")), colorScheme);
	await enlarge(page, 320);
	await page.getByRole("button", { name: "More" }).click();
	const menu = page.getByRole("menu");
	await expect(menu).toBeVisible();
	expect(await brokenWords(menu)).toEqual([]);
});

// The look of a row once its transition ends. Forced colors give links a color of their own.
const look = async (row: Locator) => {
	await settle(row.page());
	return row.evaluate((node) => {
		const { backgroundColor, color, fontWeight, height, textDecorationLine } = getComputedStyle(node);
		const ink = matchMedia("(forced-colors: active)").matches ? "from the system" : color;
		return { backgroundColor, fontWeight, height, ink, textDecorationLine };
	});
};
const pointed = async (row: Locator) => {
	await row.hover();
	return look(row);
};

test("a menu link looks like the action beside it, at rest and under the pointer", async ({ colorScheme, page }) => {
	const items = [h(MenuLink, { href: "#orders" }, "Orders"), h(MenuItem, null, "Sign out")];
	await openUI(page, inMenu("Account", ...items), colorScheme);
	await page.getByRole("button", { name: "Account" }).click();
	const [link, action] = [page.getByRole("menuitem").first(), page.getByRole("menuitem").last()];
	const rest = await look(link);
	expect(await look(action)).toEqual(rest);
	const hovered = await pointed(link);
	expect(await pointed(action)).toEqual(hovered);
	expect(hovered.backgroundColor !== rest.backgroundColor).toBe(
		await page.evaluate(() => matchMedia("(hover: hover)").matches),
	);
});
