import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Menu from "@/components/actions/Menu";

import MenuItem from "./MenuItem";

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
