import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import DataTable from "@/components/data/DataTable";
import SortHeader from "@/components/data/SortHeader";
import type { DataGridColumn } from "@/types/grid";

import DataGrid from "./DataGrid";

interface Item {
	name: string;
	kind: string;
	units: number;
	price: number;
}

const items: Item[] = [
	{ name: "Lamp", kind: "Home", units: 12, price: 49 },
	{ name: "Mug", kind: "Kitchen", units: 4, price: 9 },
	{ name: "Chair", kind: "Home", units: 0, price: 119 },
];
const columns: DataGridColumn<Item>[] = [
	{
		id: "name",
		header: "Product",
		footer: "Total",
		rowHeader: true,
		slot: "primary",
		sortable: true,
		value: ({ name }) => name,
	},
	{ id: "kind", header: "Category", slot: "secondary", value: ({ kind }) => kind },
	{
		id: "units",
		header: "In stock",
		align: "end",
		footer: (rows) => rows.reduce((sum, { units }) => sum + units, 0),
		slot: "field",
		sortable: true,
		value: ({ units }) => units,
	},
	{ id: "price", header: "Price", cell: ({ price }) => `$${String(price)}`, slot: "amount" },
];
const labels = {
	next: "Next page",
	pages: "Pages of products",
	previous: "Previous page",
	range: (first: number, last: number, total?: number) => `${String(first)}–${String(last)} of ${String(total)}`,
};

const grid = ({ pageSize = 3, ...props }: Partial<ComponentProps<typeof DataGrid<Item>>> = {}) => {
	const rowId = ({ name }: Item) => name;
	return h(DataGrid<Item>, { "aria-label": "Products", columns, labels, pageSize, rowId, rows: items, ...props });
};

const record = (name: string, kind?: string, units?: number, price?: string) =>
	h(
		"tr",
		{ key: name },
		h("th", { "data-cell": "primary", scope: "row" }, name),
		h("td", { "data-cell": "secondary" }, kind),
		h("td", { "data-align": "end", "data-cell": "field", "data-label": "In stock" }, units),
		h("td", { "data-cell": "amount" }, price),
	);

const numbers = { "data-align": "end", scope: "col" };

// The same table from its parts, with the markers a grid takes from the columns.
const byHand = h(
	DataTable,
	{ "aria-label": "By hand", compact: "controls" },
	h(
		"thead",
		null,
		h(
			"tr",
			null,
			h(SortHeader, null, "Product"),
			h("th", { scope: "col" }, "Category"),
			h(SortHeader, numbers, "In stock"),
			h("th", { scope: "col" }, "Price"),
		),
	),
	h(
		"tbody",
		null,
		items.map(({ kind, name, price, units }) => record(name, kind, units, `$${String(price)}`)),
	),
	h("tfoot", null, record("Total", undefined, 16)),
);

const looks = (table: Locator) =>
	table.evaluate((root) => {
		const start = root.getBoundingClientRect();
		return Array.from(root.querySelectorAll("tr, th, td, button"), (part) => {
			const { height, left, top, width } = part.getBoundingClientRect();
			// An empty total takes no room in a record, so it has no place there.
			const box = [left - start.left, top - start.top, width, height].map(Math.round);
			const place = width === 0 ? "hidden" : box;
			const { backgroundColor, borderTop, color, fontSize, fontWeight, padding, textAlign } =
				getComputedStyle(part);
			return { backgroundColor, borderTop, color, fontSize, fontWeight, padding, place, textAlign };
		});
	});

test("looks like a DataTable built by hand", async ({ colorScheme, page }) => {
	await openUI(page, h("div", null, byHand, grid()), colorScheme);
	const compare = async () => {
		const expected = await looks(page.getByRole("table", { name: "By hand" }));
		expect(expected).toHaveLength(27);
		expect(await looks(page.getByRole("table", { name: "Products" }))).toEqual(expected);
	};
	await compare();
	await enlarge(page, 320);
	await compare();
});

test("a form and links sort and page without scripts", async ({ colorScheme, noScripts, page }) => {
	const served = grid({
		defaultSort: { column: "units", direction: "ascending" },
		pageHref: (number) => `/products?page=${String(number)}`,
		server: { total: 7 },
		sortName: "sort",
	});
	for (const browser of [noScripts, page]) {
		await browser.route("**/products?*", (route) => route.fulfill({ status: 204 }));
		await openUI(browser, h("form", { action: "/products" }, served), colorScheme);
		await browser.bringToFront();
		const follow = async (control: Locator, query: string) => {
			const request = browser.waitForRequest("**/products?*");
			await control.press("Enter");
			expect(new URL((await request).url()).search).toBe(query);
		};
		await follow(browser.getByRole("button", { name: "In stock" }), "?sort=units.descending");
		await follow(browser.getByRole("link", { name: "Next page" }), "?page=2");
	}
});

for (const dir of ["ltr", "rtl"]) {
	test(`narrow records keep every value and the sort buttons in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, h("div", { style: { maxWidth: "20rem" } }, grid({ pageSize: 2 })), colorScheme, dir);
		const row = page.getByRole("row", { name: /Lamp/u });
		const name = inline(await bounds(row.getByText("Lamp")), dir);
		expect(name.start).toBeLessThan(inline(await bounds(row.getByText("$49")), dir).start);
		await expect(row.getByText("12")).toBeVisible();
		await expect(row.getByText("Home")).toBeVisible();
		for (const sort of ["Product", "In stock"]) {
			await expect(page.getByRole("button", { name: sort })).toBeVisible();
		}
		const scroll = page.locator(".baui-table-scroll");
		expect(await scroll.evaluate((box) => box.scrollWidth - box.clientWidth)).toBeLessThanOrEqual(0);
		const pages = await bounds(page.getByRole("navigation", { name: "Pages of products" }));
		expect(pages.top - (await bounds(scroll)).bottom, "Room above the pages").toBeGreaterThanOrEqual(12);
	});
}

test("placeholders take room in every place of a narrow record", async ({ colorScheme, page }) => {
	await openUI(page, h("div", { style: { maxWidth: "20rem" } }, grid({ "aria-busy": true, rows: [] })), colorScheme);
	const parts = page.locator(".baui-skeleton");
	const widths = await parts.evaluateAll((all) => all.map((part) => part.getBoundingClientRect().width));
	expect(widths).toHaveLength(3 * columns.length + 1);
	expect(Math.min(...widths)).toBeGreaterThanOrEqual(24);
});

for (const dir of ["ltr", "rtl"]) {
	test(`at 200% text words stay whole and nothing scrolls sideways in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, grid({ pageSize: 2 }), colorScheme, dir);
		for (const width of [375, 320]) {
			await enlarge(page, width);
			expect(await brokenWords(page.locator(".baui-data-grid")), `Broken at ${String(width)}px`).toEqual([]);
			const spill = await page.evaluate(() => {
				const boxes = document.querySelectorAll("html, .baui-table-scroll");
				return Array.from(boxes, ({ clientWidth, scrollWidth }) => scrollWidth - clientWidth);
			});
			expect(Math.max(...spill), `Wider than its box at ${String(width)}px`).toBeLessThanOrEqual(0);
		}
	});
}

const app = `
	import { useState } from "react";
	import { DataGrid } from "./src";
	const rows = Array.from({ length: 25 }, (_, index) => ({ id: index + 1, units: (index * 7) % 25 }));
	const columns = [
		{ id: "id", header: "Item", rowHeader: true, value: ({ id }) => id },
		{ id: "units", header: "In stock", sortable: true, value: ({ units }) => units },
	];
	const labels = {
		next: "Next page",
		pages: "Pages of items",
		previous: "Previous page",
		range: (first, last, total) => first + " to " + last + " of " + total,
	};
	const App = () => {
		const [few, setFew] = useState(false);
		const filter = h("input", { type: "checkbox", checked: few, onChange: () => setFew(!few) });
		const shown = few ? rows.slice(0, 12) : rows;
		const props = { columns, defaultPageSize: 10, labels, rowId: ({ id }) => String(id), rows: shown };
		return h("div", null, h("label", null, filter, "Only a few"), h(DataGrid, { "aria-label": "Items", ...props }));
	};
	render(h(App));
`;

test("sorts, pages and filters by keyboard and tells which rows show", async ({ colorScheme, page }) => {
	await mountUI(page, app, colorScheme);
	const status = page.locator(".baui-data-grid [aria-live]");
	const first = page.getByRole("rowheader").first();
	const sort = page.getByRole("button", { name: "In stock" });
	await sort.press("Enter");
	await expect(page.getByRole("columnheader", { name: "In stock" })).toHaveAttribute("aria-sort", "ascending");
	await expect(sort).toBeFocused();
	await expect(first).toHaveText("1");
	await sort.press("Enter");
	await expect(first).toHaveText("8");
	const next = page.getByRole("button", { name: "Next page" });
	await next.press("Enter");
	await expect(status).toHaveText("11 to 20 of 25");
	await next.press("Enter");
	await expect(status).toHaveText("21 to 25 of 25");
	await page.getByRole("checkbox", { name: "Only a few" }).press("Space");
	await expect(status).toHaveText("11 to 12 of 12");
	await expect(page.getByRole("button", { name: "2", exact: true })).toHaveAttribute("aria-current", "page");
});
