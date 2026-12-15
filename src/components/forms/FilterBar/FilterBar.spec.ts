import { activate } from "@e2e/activateChoice";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import FilterBar from "./FilterBar";

test("filter controls wrap and reset with the native form", async ({ colorScheme, page }) => {
	const bar = h(
		FilterBar,
		{ "aria-label": "Results", style: { width: "11rem" } },
		h(
			"label",
			null,
			"Order status",
			h("select", { name: "status" }, h("option", null, "Any"), h("option", null, "Late")),
		),
		h("button", { type: "reset" }, "Clear all filters"),
	);
	await openUI(page, h("form", null, bar), colorScheme);
	const status = page.getByRole("combobox", { name: "Order status" });
	await status.focus();
	await status.selectOption("Late");
	await expect(status).toHaveValue("Late");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(status).toHaveValue("Any");
});

const linked = h(
	FilterBar,
	{
		"aria-label": "تصفية الطلبات",
		clearHref: "#all",
		clearLabel: "مسح الكل",
		dir: "rtl",
		filters: [
			{ id: "late", href: "#north", label: "الحالة: متأخر", removeLabel: "الحالة: متأخر، إزالة" },
			{ id: "north", href: "#late", label: "المنطقة: الشمال", removeLabel: "المنطقة: الشمال، إزالة" },
		],
		filtersLabel: "عوامل التصفية النشطة",
		lang: "ar",
	},
	h("label", null, "بحث", h("input", { type: "search" })),
);

test("linked chips wrap in a narrow bar and remove filters without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const browser of [noScripts, page]) {
		await openUI(browser, h("form", { style: { maxInlineSize: "15rem" } }, linked), colorScheme);
		const chips = browser.getByRole("list", { name: "عوامل التصفية النشطة" }).getByRole("link");
		await expect(chips).toHaveCount(2);
		// Tag's own spec covers its remove control. Clear all is FilterBar's own action.
		await checkTarget(browser.getByRole("link", { name: "مسح الكل" }));
		await activate(chips.first(), hasTouch);
		await expect(browser).toHaveURL(/#north$/u);
	}
	await page.getByRole("searchbox").focus();
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("link", { name: "الحالة: متأخر، إزالة" }));
	await page.keyboard.press("Shift+Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("link", { name: "مسح الكل" }));
	await page.keyboard.press("Enter");
	await expect(page).toHaveURL(/#all$/u);
});
