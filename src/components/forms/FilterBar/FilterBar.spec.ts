import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Chip from "@/components/forms/Chip";
import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Segmented from "@/components/forms/Segmented";
import Select from "@/components/forms/Select";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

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

test("the action that clears all chips follows the last one on its line", async ({ colorScheme, page }) => {
	await openUI(page, h("div", { style: { inlineSize: "15rem" } }, linked), colorScheme);
	const chips = page.getByRole("list", { name: "عوامل التصفية النشطة" }).getByRole("link");
	const [first, last] = [await bounds(chips.first()), await bounds(chips.last())];
	expect(last.top, "The chips take two lines").toBeGreaterThan(first.bottom);
	const clear = await bounds(page.getByRole("link", { name: "مسح الكل" }));
	expect((clear.top + clear.bottom) / 2).toBeCloseTo((last.top + last.bottom) / 2, 0);
});

test("fields, chips and segments in a row are as tall as the actions", async ({ colorScheme, page }) => {
	const options = [{ label: "Berlin", value: "Berlin" }];
	const row = (name: string) => [
		h(Input, { "aria-label": `${name} search`, key: "search", style: { inlineSize: "8rem" }, type: "search" }),
		h(Input, { "aria-label": `${name} day`, key: "day", style: { inlineSize: "10rem" }, type: "date" }),
		h(Select, { "aria-label": `${name} city`, key: "city", options }),
		h(Select, { "aria-label": `${name} status`, icon: null, key: "status", options, variant: "filter" }),
		h(Chip, { "aria-label": `${name} late`, children: "Late", key: "late", name: `${name}-late` }),
		h(Segmented, { "aria-label": `${name} view`, key: "view", name: `${name}-view`, options }),
		h(Button, { "aria-label": `${name} apply`, key: "apply" }, "Apply"),
	];
	const field = h(Field, { label: "Orders", children: () => h(Cluster, null, row("Field")) });
	const rows = [h(FilterBar, { key: "bar" }, row("Bar")), h(Cluster, { key: "row" }, row("Row")), field];
	await openUI(page, h("div", null, ...rows), colorScheme);
	for (const size of ["100%", "200%"]) {
		await page.addStyleTag({ content: `html { font-size: ${size} }` });
		for (const name of ["Bar", "Row", "Field"]) {
			const { height } = await bounds(page.getByLabel(`${name} apply`));
			for (const control of ["search", "day", "city", "status", "late", "view"]) {
				const label = `${name} ${control}`;
				// The checkbox of a chip lies inside its border.
				const tall = await page
					.getByLabel(label)
					.evaluate((node) => (node.closest(".baui-chip") ?? node).getBoundingClientRect().height);
				expect(tall, `${label} at ${size}`).toBeCloseTo(height, 1);
			}
		}
	}
});

test("in a wide bar the search shares one row with the other controls, and the last one ends it", async ({
	colorScheme,
	page,
}) => {
	const options = [{ label: "Paid", value: "paid" }];
	const bar = h(
		FilterBar,
		{ "aria-label": "Orders" },
		h(Input, { "aria-label": "Search", type: "search" }),
		h(Select, { "aria-label": "Status", options }),
		h(Button, null, "Export"),
	);
	await page.setViewportSize({ width: 1024, height: 600 });
	await openUI(page, h(Panel, null, bar), colorScheme);
	const [search, status, last, row] = await Promise.all([
		bounds(page.getByLabel("Search")),
		bounds(page.getByLabel("Status")),
		bounds(page.getByRole("button", { name: "Export" })),
		bounds(page.locator(".baui-filters")),
	]);
	expect([status.top, last.top]).toEqual([search.top, search.top]);
	expect(status.left - search.right).toBeLessThanOrEqual(12);
	expect(last.right).toBeCloseTo(row.right, 0);
});

test("in a narrow bar two selects fill a row together", async ({ colorScheme, page }) => {
	const options = [{ label: "Any", value: "any" }];
	const bar = h(
		FilterBar,
		{ "aria-label": "Orders" },
		h(Input, { "aria-label": "Search", type: "search" }),
		h(Select, { "aria-label": "Status", options }),
		h(Select, { "aria-label": "Source", options }),
	);
	await page.setViewportSize({ width: 342, height: 600 });
	await openUI(page, h(Panel, null, bar), colorScheme);
	const [search, status, source] = await Promise.all([
		bounds(page.getByLabel("Search")),
		bounds(page.getByLabel("Status")),
		bounds(page.getByLabel("Source")),
	]);
	expect(status.top).toBeGreaterThan(search.top);
	expect(source.top).toBe(status.top);
	expect(source.width).toBeCloseTo(status.width, 0);
	expect(source.right - status.left).toBeGreaterThan(260);
});

test("in a narrow bar a select beside a button keeps the width of its longest option", async ({
	colorScheme,
	page,
}) => {
	const options = [{ label: "Any", value: "any" }];
	const select = h(Select, { "aria-label": "Status", options });
	await page.setViewportSize({ width: 342, height: 600 });
	await openUI(page, h(Panel, null, select), colorScheme);
	const alone = await bounds(page.getByLabel("Status"));
	const bar = h(FilterBar, { "aria-label": "Orders" }, select, h(Button, null, "Apply"));
	await openUI(page, h(Panel, null, bar), colorScheme);
	expect((await bounds(page.getByLabel("Status"))).width).toBeCloseTo(alone.width, 0);
});
