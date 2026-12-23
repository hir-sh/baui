import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge, lineCount } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import DataTable from "@/components/data/DataTable";

const items = ["City tote", "Travel bag", "Mini tote", "Weekender", "Card holder", "Belt bag"];
const field = (label: string, value: string) => h("td", { "data-cell": "field", "data-label": label }, value);

const stock = ({ width = "20rem", ...props }: ComponentProps<typeof DataTable> & { width?: string }) =>
	h(
		DataTable,
		{ "aria-label": "Stock", scrollProps: { style: { maxBlockSize: "14rem", maxInlineSize: width } }, ...props },
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { "data-cell": "select" }, h("input", { "aria-label": "Select all", type: "checkbox" })),
				["Item", "SKU", "Reserved", "Incoming", "Value"].map((name) => h("th", { key: name }, name)),
			),
		),
		h(
			"tbody",
			null,
			items.map((name, index) =>
				h(
					"tr",
					{ key: name },
					h(
						"td",
						{ "data-cell": "select" },
						h("input", { "aria-label": `Select ${name}`, type: "checkbox" }),
					),
					h("th", { "data-cell": "primary" }, h("a", { href: "/item" }, name)),
					h("td", { "data-cell": "id" }, `SKU-${String(index)}`),
					field("Reserved", "14"),
					field("Incoming", "40"),
					h("td", { "data-cell": "amount" }, "$2,400"),
				),
			),
		),
		h(
			"tfoot",
			null,
			h(
				"tr",
				null,
				h("td", { "data-cell": "select" }),
				h("th", { "data-cell": "primary" }, "Total"),
				h("td", { "data-cell": "id" }),
				field("Reserved", "84"),
				field("Incoming", "240"),
				h("td", { "data-cell": "amount" }, "$14,400"),
			),
		),
	);

const wide = { style: { minInlineSize: "60rem" } };
const area = (page: Page) => page.locator(".baui-table-scroll");
const scroll = (page: Page, dir: string, inlineTo: number, blockTo: number) =>
	area(page).evaluate(
		(element, [left, top]) => {
			element.scrollTo({ behavior: "instant", left, top });
		},
		[dir === "rtl" ? -inlineTo : inlineTo, blockTo] as const,
	);

for (const dir of ["ltr", "rtl"]) {
	test(`the header and both edge columns stay in view in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, stock({ ...wide, stickyColumn: "both", stickyHeader: true }), colorScheme, dir);
		const row = page.getByRole("row", { name: /Weekender/u });
		const parts = {
			box: row.getByRole("checkbox"),
			item: row.getByRole("rowheader"),
			value: row.getByText("$2,400"),
			corner: page.getByRole("columnheader", { name: "Item" }),
		};
		const read = async () => ({
			box: inline(await bounds(parts.box), dir).start,
			item: inline(await bounds(parts.item), dir).start,
			value: inline(await bounds(parts.value), dir).end,
			corner: inline(await bounds(parts.corner), dir).start,
			top: (await bounds(parts.corner)).top,
		});
		const before = await read();
		const frame = await bounds(area(page));
		expect(before.value, "Last column in view at rest").toBeCloseTo(inline(frame, dir).end, 0);
		await scroll(page, dir, 200, 90);
		const after = await read();
		for (const key of ["box", "item", "value", "corner", "top"] as const) {
			expect(after[key], key).toBeCloseTo(before[key], 0);
		}
		const sku = inline(await bounds(row.getByText("SKU-3")), dir).start;
		expect(sku, "The other columns scroll").toBeLessThan(after.item + 100);
		// What scrolls away must not show through the parts that stay.
		const covered = await parts.item.evaluate((cell, atEnd) => {
			const { height, left, right, top } = cell.getBoundingClientRect();
			return cell.contains(document.elementFromPoint(atEnd ? right - 20 : left + 20, top + height / 2));
		}, dir === "rtl");
		expect(covered).toBe(true);
	});
}

for (const dir of ["ltr", "rtl"]) {
	test(`focus scrolls a control clear of the parts that stay in ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 1280, height: 800 });
		const table = {
			stickyColumn: "first",
			stickyHeader: true,
			style: { minInlineSize: "62rem" },
			width: "40rem",
		} as const;
		await openUI(page, stock(table), colorScheme, dir);
		const link = page.getByRole("link", { name: "City tote" });
		const sku = page.locator("tbody td[data-cell=id]").first();
		await sku.evaluate((cell) => (cell.tabIndex = 0));
		// Both sit under the parts that stay, where a browser counts them as visible.
		await scroll(page, dir, 200, 45);
		await link.focus();
		const header = await bounds(page.getByRole("columnheader", { name: "Item" }));
		expect((await bounds(link)).top).toBeGreaterThanOrEqual(header.bottom);
		await sku.focus();
		const item = inline(await bounds(page.getByRole("rowheader", { name: "City tote" })), dir);
		expect(inline(await bounds(sku), dir).start).toBeGreaterThanOrEqual(item.end - 1);
	});
}

test("rows show below the header, but not behind its rounded corners", async ({ colorScheme, page }) => {
	await openUI(page, stock({ dense: true, stickyHeader: true }), colorScheme);
	const header = await bounds(page.locator("thead"));
	const line = (await bounds(page.locator("tbody tr").nth(1))).top;
	const corner = () => painted(page, Math.ceil(header.left), Math.floor(header.bottom) - 3);
	const clear = await corner();
	const colors = new Set<string>();
	for (const y of [-2, -1, 0, 1, 2]) {
		colors.add(await painted(page, header.left + 4, Math.floor(line) + y));
	}
	expect(colors.size, "The line between two rows shows").toBeGreaterThan(1);
	await scroll(page, "ltr", 0, line - Math.floor(header.bottom) + 3);
	expect(await corner()).toBe(clear);
});

test("with large text on a phone every column scrolls into view", async ({ colorScheme, page }) => {
	await openUI(page, stock({ ...wide, scrollProps: {}, stickyColumn: "both" }), colorScheme);
	await enlarge(page, 320);
	const item = page.getByRole("rowheader", { name: "City tote" });
	const before = (await bounds(item)).left;
	await scroll(page, "ltr", 300, 0);
	expect(before - (await bounds(item)).left).toBeCloseTo(300, 0);
});

test("without the props, the header and columns scroll along", async ({ colorScheme, page }) => {
	await openUI(page, stock(wide), colorScheme);
	const corner = page.getByRole("columnheader", { name: "Item" });
	const before = await bounds(corner);
	await scroll(page, "ltr", 100, 60);
	const after = await bounds(corner);
	expect(before.left - after.left).toBeCloseTo(100, 0);
	expect(before.top - after.top).toBeCloseTo(60, 0);
});

for (const dir of ["ltr", "rtl"]) {
	test(`a record names its extra fields and the totals keep their places in ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		for (const width of ["20rem", "14rem"]) {
			const props = {
				compact: "controls",
				scrollProps: { style: { maxInlineSize: width } },
				stickyColumn: "both",
			} as const;
			await openUI(page, stock(props), colorScheme, dir);
			const [record, total] = [page.locator("tbody tr").first(), page.locator("tfoot tr")];
			for (const [row, values] of [
				[record, ["14", "40"]],
				[total, ["84", "240"]],
			] as const) {
				const edge = inline(await textBounds(row.locator("[data-cell=amount]")), dir);
				const { start } = inline(await bounds(row), dir);
				// The order number comes first, though a row without one leaves no line for it.
				const above = row.locator("[data-cell=id]:not(:empty), [data-cell=primary]").last();
				const tops = [(await textBounds(above)).bottom - 1];
				for (const [index, value] of values.entries()) {
					const cell = row.locator("[data-cell=field]").nth(index);
					const label = await cell.evaluate((element) => getComputedStyle(element, "::before").content);
					expect(label).toBe(`"${["Reserved", "Incoming"][index] ?? ""}"`);
					const text = await textBounds(cell);
					await expect(cell).toHaveText(value);
					expect(inline(text, dir).end, "Value at the end").toBeCloseTo(edge.end, 0);
					expect(inline(text, dir).start - start, "Room for the name").toBeGreaterThan(100);
					expect(text.top, "Below the line before").toBeGreaterThan(tops.at(-1) ?? 0);
					tops.push(text.bottom - 1);
				}
			}
			const amounts = [record, total].map(
				async (row) => inline(await textBounds(row.locator("[data-cell=amount]")), dir).end,
			);
			const [amount, sum] = await Promise.all(amounts);
			expect(amount).toBeCloseTo(sum ?? 0, 0);
			await expect(total.locator("[data-cell=id]:empty")).toBeHidden();
			const spill = await area(page).evaluate((element) => element.scrollWidth - element.clientWidth);
			expect(spill).toBeLessThanOrEqual(0);
		}
	});
}

test("a table shows fields without their names and sets off the totals", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, stock({ compact: "controls", width: "70rem" }), colorScheme);
	const cell = page.locator("[data-cell=field]").first();
	expect(await cell.evaluate((element) => getComputedStyle(element, "::before").content)).toBe("none");
	const [heading, value, total] = [
		page.getByRole("columnheader", { name: "Reserved" }),
		cell,
		page.locator("tfoot [data-cell=field]").first(),
	];
	const starts = await Promise.all([heading, value, total].map(async (part) => (await textBounds(part)).left));
	expect(Math.max(...starts) - Math.min(...starts), "One column").toBeLessThanOrEqual(1);
	const weight = (part: typeof cell) => part.evaluate((element) => Number(getComputedStyle(element).fontWeight));
	expect(await weight(total)).toBeGreaterThan(await weight(value));
	const heights = await page
		.locator("tbody tr")
		.evaluateAll((rows) => rows.map((row) => row.getBoundingClientRect().height));
	expect(Math.max(...heights) - Math.min(...heights), "Even rows above the totals").toBeLessThanOrEqual(1);
});

test("at 200% text a field keeps its name and value whole", async ({ colorScheme, page }) => {
	await openUI(page, stock({ compact: "controls", scrollProps: {} }), colorScheme);
	for (const width of [375, 320]) {
		await enlarge(page, width);
		expect(await brokenWords(page.getByRole("table"))).toEqual([]);
		const values = await page.locator("[data-cell=field]").all();
		expect(new Set(await Promise.all(values.map(lineCount)))).toEqual(new Set([1]));
	}
});
