import { enlarge } from "@e2e/brokenWords";
import { checkFocus, checkHoverFill } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import IconButton from "@/components/actions/IconButton";
import DataTable from "@/components/data/DataTable";
import Checkbox from "@/components/forms/Checkbox";

import SortHeader from "./SortHeader";

test("a narrow sortable column submits its next order and existing filters without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const price = h(
		SortHeader,
		{ direction: "ascending", buttonProps: { type: "submit", name: "sort", value: "-price" } },
		"Price",
	);
	const table = h(
		DataTable,
		{ compact: true, "aria-label": "Orders" },
		h("thead", null, h("tr", null, price)),
		h("tbody", null, h("tr", null, h("td", null, "$8"))),
	);
	const form = h("form", { action: "/orders" }, h("input", { type: "hidden", name: "status", value: "open" }), table);
	for (const browser of [noScripts, page]) {
		await browser.route("**/orders?*", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, form, colorScheme);
		await browser.bringToFront();
		const control = browser.getByRole("button", { name: "Price" });
		await expect(control).toBeVisible();
		const request = browser.waitForRequest("**/orders?*");
		await control.press("Enter");
		expect(new URL((await request).url()).search).toBe("?status=open&sort=-price");
	}
});

test("the hover fill sits evenly inside the header strip", async ({ colorScheme, page }) => {
	const price = h(SortHeader, { direction: "ascending" }, "Monthly price");
	const table = h(
		DataTable,
		{ "aria-label": "Plans" },
		h("thead", null, h("tr", null, h("th", { scope: "col" }, "Plan"), price)),
		h("tbody", null, h("tr", null, h("td", null, "Team"), h("td", null, "$28"))),
	);
	await openUI(page, table, colorScheme);
	const control = page.getByRole("button", { name: "Monthly price" });
	const gaps = await control.evaluate((button) => {
		const own = button.getBoundingClientRect();
		const strip = button.closest("th")?.getBoundingClientRect() ?? own;
		return {
			top: own.top - strip.top,
			bottom: strip.bottom - own.bottom,
			side: Math.min(own.left - strip.left, strip.right - own.right),
		};
	});
	expect(gaps.top, "Space above the hover fill").toBeGreaterThan(0);
	expect(gaps.bottom).toBeCloseTo(gaps.top, 0);
	expect(gaps.side).toBeCloseTo(gaps.top, 0);
	await checkHoverFill(control);
});

test("sort buttons above records wrap before they cover another control", async ({ colorScheme, page }) => {
	const widths = Array.from({ length: 16 }, (_, index) => `${String(12 + index)}rem`);
	const strip = (width: string) =>
		h(
			DataTable,
			{ "aria-label": width, compact: "controls", key: width, scrollProps: { style: { maxInlineSize: width } } },
			h(
				"thead",
				null,
				h(
					"tr",
					null,
					h(
						"th",
						{ "data-cell": "select" },
						h(Checkbox, { label: "", "aria-label": `Select all in ${width}` }),
					),
					["Date", "Status", "Amount"].map((name) => h(SortHeader, { key: name }, name)),
					h(
						"th",
						{ "data-cell": "actions" },
						h(IconButton, { "aria-label": `Columns in ${width}`, variant: "quiet" }, "⋯"),
					),
				),
			),
			h("tbody", null, h("tr", null, h("td", { "data-cell": "primary" }, "Avery Lee"))),
		);
	await openUI(page, h("div", null, widths.map(strip)), colorScheme);
	const covered = () =>
		page.locator("thead").evaluateAll((heads) =>
			heads.flatMap((head) => {
				const boxes = Array.from(head.querySelectorAll("label, button"), (one) => one.getBoundingClientRect());
				const meets = (a: DOMRect, b: DOMRect) =>
					a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
				return boxes.flatMap((a, index) => boxes.slice(index + 1).filter((b) => meets(a, b)));
			}),
		);
	const spills = () =>
		page
			.locator(".baui-table-scroll")
			.evaluateAll((areas) =>
				areas.map((area) => area.scrollWidth - area.clientWidth).filter((spill) => spill > 0),
			);
	expect(await covered()).toEqual([]);
	expect(await spills()).toEqual([]);
	const columns = page.getByRole("button", { name: "Columns in 20rem" });
	await columns.focus();
	await checkFocus(columns);
	await enlarge(page, 390);
	expect(await covered()).toEqual([]);
	expect(await spills()).toEqual([]);
});
