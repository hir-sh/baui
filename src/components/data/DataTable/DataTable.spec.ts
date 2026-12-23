import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Badge from "@/components/data/Badge";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";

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
	const [id, status, amount] = await Promise.all(
		["#123", "Paid", "$120"].map(async (text) => bounds(tiny.getByText(text))),
	);
	expect(status?.top).toBeGreaterThanOrEqual(id?.bottom ?? Number.NaN);
	expect(amount?.top).toBeLessThan(status?.bottom ?? Number.NaN);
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

const selectable = (busy: boolean) =>
	h(
		DataTable,
		{ "aria-busy": busy, "aria-label": busy ? "Updating" : "Orders" },
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { scope: "col" }, "Pick"),
				h("th", { scope: "col" }, "Customer"),
				h("th", { scope: "col" }, "Gift"),
			),
		),
		h(
			"tbody",
			null,
			["Avery", "Sam"].map((name) =>
				h(
					"tr",
					{ key: name },
					h("td", null, h("input", { "aria-label": `Select ${name}`, type: "checkbox" })),
					h("td", { "data-cell": "primary" }, name),
					h(
						"td",
						null,
						h("input", { "aria-label": `Gift wrap for ${name}`, role: "switch", type: "checkbox" }),
					),
				),
			),
		),
	);

// Forced colors keep the alpha of a transparent fill but change its color.
const clear = /, 0\)$/u;

test("a checked first-cell checkbox fills its row, also without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, selectable(false), colorScheme);
		const table = browserPage.getByRole("table", { name: "Orders" });
		const avery = table.getByRole("cell", { name: "Select Avery" });
		const sam = table.getByRole("cell", { name: "Select Sam" });
		await expect(avery).toHaveCSS("background-color", clear);
		await table.getByRole("checkbox", { name: "Select Avery" }).check();
		await expect(avery).not.toHaveCSS("background-color", clear);
		await table.getByRole("switch", { name: "Gift wrap for Sam" }).check();
		await expect(sam).toHaveCSS("background-color", clear);
		await table.getByRole("checkbox", { name: "Select Avery" }).uncheck();
		await expect(avery).toHaveCSS("background-color", clear);
	}
});

test("busy rows read quieter until the update ends", async ({ colorScheme, page }) => {
	await openUI(page, h("div", null, selectable(false), selectable(true)), colorScheme);
	const cell = (name: string) => page.getByRole("table", { name }).getByRole("cell", { name: "Avery", exact: true });
	const ink = await cell("Orders").evaluate((element) => getComputedStyle(element).color);
	await expect(cell("Updating")).not.toHaveCSS("color", ink);
});

for (const dir of ["ltr", "rtl"]) {
	test(`${dir} records keep names, order numbers, statuses and prices whole at 200% text`, async ({
		colorScheme,
		page,
	}) => {
		const cells = [
			h("td", { "data-cell": "id", key: "id" }, "#1048"),
			h(
				"td",
				{ "data-cell": "primary", key: "primary" },
				h(Avatar, { alt: "", name: "Kim Gonzales" }),
				"Gonzales",
			),
			h("td", { "data-cell": "secondary", key: "secondary" }, "Backpack"),
			h("td", { "data-cell": "status", key: "status" }, h(Badge, { tone: "green" }, "Delivered")),
			h("td", { "data-cell": "amount", key: "amount" }, "$1,449.00"),
		];
		const table = h(DataTable, { "aria-label": "Orders", compact: true }, h("tbody", null, h("tr", null, cells)));
		await openUI(page, h(Panel, { dir }, table), colorScheme);
		for (const width of [375, 320]) {
			await enlarge(page, width);
			expect(await brokenWords(page.getByRole("table")), `Broken at ${String(width)}px`).toEqual([]);
			const spill = await page
				.locator(".baui-table-scroll")
				.evaluate((element) => element.scrollWidth - element.clientWidth);
			expect(spill, `Wider than its panel at ${String(width)}px`).toBeLessThanOrEqual(0);
		}
	});
}

for (const dir of ["ltr", "rtl"]) {
	test(`a message across all columns starts at the first column in ${dir}`, async ({ colorScheme, page }) => {
		const text = "No matching items";
		await openUI(
			page,
			h(DataTable, { "aria-label": "Stock" }, h("tbody", null, h("tr", null, h("td", { colSpan: 7 }, text)))),
			colorScheme,
			dir,
		);
		const cell = page.getByRole("cell", { name: text });
		const gap = inline(await textBounds(cell), dir).start - inline(await bounds(cell), dir).start;
		expect(gap).toBeLessThanOrEqual(20);
	});
}

test("a column of numbers ends in one line, but not in a record", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	const marks = [{ "data-cell": "primary" }, { "data-cell": "secondary" }, { "data-cell": "field" }];
	const row = (name: string, ...cells: string[]) => {
		const content = cells.map((cell, at) =>
			h("td", { key: cell, "data-align": at > 0 ? "end" : undefined, ...(name && marks[at]) }, cell),
		);
		return h("tr", { key: name }, content, h("td", { "data-cell": "amount" }, `${name}$20`));
	};
	const rows = [row("a", "City tote", "8 boxes", "7"), row("b", "Travel bag", "12 boxes", "1,240")];
	const open = (width: string, compact: boolean) => {
		const props = { "aria-label": "Stock", compact, scrollProps: { style: { width } } };
		const head = h("thead", null, row("", "Item", "Packed", "Units sold"));
		return openUI(page, h(DataTable, props, head, h("tbody", null, rows)), colorScheme);
	};
	const edges = (names: string[]) =>
		Promise.all(names.map((name) => textBounds(page.getByText(name, { exact: true }))));
	for (const width of ["70rem", "30rem"]) {
		await open(width, false);
		for (const names of [
			["Packed", "8 boxes", "12 boxes"],
			["Units sold", "7", "1,240"],
		]) {
			const ends = (await edges(names)).map(({ right }) => right);
			expect(Math.max(...ends) - Math.min(...ends), `${String(names[0])} at ${width}`).toBeLessThanOrEqual(1);
		}
	}
	await open("20rem", true);
	const [name, packed] = await edges(["City tote", "8 boxes"]);
	expect(packed?.left, "The second line starts below the name").toBeCloseTo(name?.left ?? 0, 0);
});
