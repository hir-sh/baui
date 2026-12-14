import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import DataTable from "./DataTable";

const orders = (width: string, date: React.ReactNode = "Dec 6", dateProps: React.ComponentProps<"td"> = {}) =>
	h(
		DataTable,
		{ "aria-label": width, compact: true, scrollProps: { style: { width, maxWidth: "100%" } } },
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { scope: "col" }, "ID"),
				h("th", { scope: "col" }, "Customer"),
				h("th", { scope: "col" }, "Product"),
				h("th", { scope: "col", "data-cell": "date" }, "Date"),
				h("th", { scope: "col" }, "Status"),
				h("th", { scope: "col" }, "Amount"),
			),
		),
		h(
			"tbody",
			null,
			h(
				"tr",
				null,
				h("th", { scope: "row", "data-cell": "id" }, "#123"),
				h("td", { "data-cell": "primary" }, "May"),
				h("td", { "data-cell": "secondary" }, "AirPods"),
				h("td", { "data-cell": "date", ...dateProps }, date),
				h("td", { "data-cell": "status" }, "Paid"),
				h("td", { "data-cell": "amount" }, "$120"),
			),
		),
	);

test("table headers stay accessible when records switch from two to three lines", async ({ colorScheme, page }) => {
	await openUI(page, h("div", null, orders("17rem"), orders("14rem")), colorScheme);
	const table = page.getByRole("table", { name: "17rem" });
	await expect(table.getByRole("columnheader", { name: "Customer" })).toHaveCount(1);
	await expect(table.getByRole("rowheader")).toHaveText("#123");
	await expect(table.getByText("Dec 6")).toBeHidden();
	await expect(table.getByText("$120")).toHaveCSS("grid-row-start", "1");
	const tiny = page.getByRole("table", { name: "14rem" });
	await expect(tiny.getByText("$120")).toHaveCSS("grid-row-start", "3");
	await expect(tiny.getByText("Paid")).toHaveCSS("grid-row-start", "3");
});

test("narrow records keep a date action reachable with its column heading", async ({ colorScheme, page }) => {
	await openUI(page, orders("14rem", h("a", { href: "#delivery" }, "Reschedule")), colorScheme);
	await expect(page.getByRole("columnheader", { name: "Date" })).toBeVisible();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	const action = page.getByRole("link", { name: "Reschedule" });
	await expect(action).toBeFocused();
	await action.press("Enter");
	await expect(page).toHaveURL(/#delivery$/u);
});

test("a focusable date cell stays in the keyboard path on narrow screens", async ({ colorScheme, page }) => {
	await openUI(page, orders("14rem", "Dec 8", { tabIndex: 0 }), colorScheme);
	await page.keyboard.press("Tab");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("cell", { name: "Dec 8" })).toBeFocused();
});

test("a sortable comparison keeps its headers and scrolls locally", async ({ colorScheme, page }) => {
	const sortable = h(
		DataTable,
		{ compact: true, scrollProps: { style: { width: "12rem" } }, style: { minWidth: "24rem" } },
		h("caption", null, "Prices"),
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { scope: "col" }, h("button", { type: "button" }, "Item")),
				h("th", { scope: "col", "aria-sort": "ascending" }, h(Button, null, "Price")),
			),
		),
		h("tbody", null, h("tr", null, h("td", null, "Book"), h("td", null, "€10"))),
	);
	await openUI(page, sortable, colorScheme);
	const button = page.getByRole("button", { name: /Price/u });
	await expect(button).toBeVisible();
	await page.keyboard.press("Tab");
	expect(
		await page.evaluate(
			() =>
				document.activeElement instanceof HTMLElement &&
				document.activeElement.scrollWidth > document.activeElement.clientWidth,
		),
	).toBe(true);
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: /Item/u })).toBeFocused();
	await page.keyboard.press("Tab");
	await expect(button).toBeFocused();
});
