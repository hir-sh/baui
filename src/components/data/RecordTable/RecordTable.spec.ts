import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h, type ReactNode } from "react";

import IconButton from "@/components/actions/IconButton";
import DataTable from "@/components/data/DataTable";
import SortHeader from "@/components/data/SortHeader";
import Checkbox from "@/components/forms/Checkbox";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Avatar from "@/components/media/Avatar";

const names = ["Avery Lee", "Sam Rivera"];
const check = (label: string) => h(Checkbox, { label: h(VisuallyHidden, null, label) });

const orders = (width: string, compact: "controls" | true = "controls", sortsDates = true) =>
	h(
		DataTable,
		{ "aria-label": "Orders", compact, scrollProps: { style: { maxWidth: width } } },
		h(
			"thead",
			null,
			h(
				"tr",
				null,
				h("th", { "data-cell": "select" }, check("Select all")),
				h("th", null, "Order"),
				h("th", null, "Customer"),
				sortsDates
					? h(SortHeader, { "data-cell": "date" } as object, "Date")
					: h("th", { "data-cell": "date" }, "Date"),
				h(SortHeader, null, "Amount"),
				h("th", { "data-cell": "actions" }, h(VisuallyHidden, null, "Actions")),
			),
		),
		h(
			"tbody",
			null,
			names.map((name) =>
				h(
					"tr",
					{ key: name },
					h("td", { "data-cell": "select" }, check(`Select ${name}`)),
					h("th", { "data-cell": "id" }, "#1048"),
					h("td", { "data-cell": "primary" }, h(Avatar, { alt: "", name }), h("span", null, name)),
					h("td", { "data-cell": "date" }, "Dec 14"),
					h("td", { "data-cell": "amount" }, "$120"),
					h(
						"td",
						{ "data-cell": "actions" },
						h(IconButton, { "aria-label": `Actions for ${name}`, variant: "quiet" }, "⋯"),
					),
				),
			),
		),
	);

const middle = async (locator: Locator) => {
	const { bottom, top } = await bounds(locator);
	return (top + bottom) / 2;
};
const smallest = async (parts: Locator[]) => {
	const boxes = await Promise.all(parts.map((part) => bounds(part)));
	return Math.min(...boxes.flatMap(({ height, width }) => [height, width]));
};
const spill = (page: Page) =>
	page.locator(".baui-table-scroll").evaluate((element) => element.scrollWidth - element.clientWidth);

test("records keep the header's checkbox and sort buttons, also without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, orders("20rem"), colorScheme);
		const table = browserPage.getByRole("table", { name: "Orders" });
		await expect(table.getByRole("columnheader")).toHaveCount(6);
		const header = await bounds(table.getByRole("row").first());
		const sort = table.getByRole("button", { name: /Amount/u });
		expect((await bounds(sort)).bottom).toBeLessThanOrEqual(header.bottom);
		const all = table.getByRole("checkbox", { name: "Select all" });
		await all.focus();
		await browserPage.keyboard.press("Space");
		await expect(all).toBeChecked();
		const first = table.getByRole("checkbox", { name: "Select Avery Lee" });
		for (const next of [table.getByRole("button", { name: /Date/u }), sort, first]) {
			await browserPage.keyboard.press("Tab");
			await expect(next).toBeFocused();
		}
		await browserPage.keyboard.press("Space");
		await expect(first).toBeChecked();
		await expect(table.getByRole("checkbox", { name: "Select Sam Rivera" })).not.toBeChecked();
	}
	expect((await bounds(page.getByText("Customer"))).width).toBeLessThanOrEqual(1);
	expect(await spill(page)).toBeLessThanOrEqual(0);
});

for (const dir of ["ltr", "rtl"]) {
	test(`the checkbox starts a record and the actions end it in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, orders("20rem"), colorScheme, dir);
		const all = page.getByRole("checkbox", { name: "Select all" });
		for (const name of names) {
			const row = page.getByRole("row", { name: new RegExp(name, "u") });
			const [box, photo, amount, action] = [
				row.getByRole("checkbox"),
				row.locator(".baui-avatar"),
				row.getByText("$120"),
				row.getByRole("button"),
			];
			const edges = await Promise.all(
				[box, photo, amount, action].map(async (part) => inline(await bounds(part), dir)),
			);
			const starts = edges.map(({ start }) => start);
			expect(starts, "Reading order").toEqual([...starts].sort((a, b) => a - b));
			expect(edges[0]?.end, "Room before the photo").toBeLessThan((edges[1]?.start ?? 0) - 4);
			expect(edges[0]?.start, "In line with the header").toBeCloseTo(inline(await bounds(all), dir).start, 0);
			const first = await middle(photo);
			expect(Math.abs((await middle(box)) - first), "Checkbox on the first line").toBeLessThanOrEqual(1);
			expect(Math.abs((await middle(action)) - first), "Actions on the first line").toBeLessThanOrEqual(1);
			const press = inline(await bounds(row.locator(".baui-choice")), dir);
			expect(press.end, "Press area clear of the photo").toBeLessThan(edges[1]?.start ?? 0);
			expect(await smallest([action, row.locator(".baui-choice")]), "Touch target").toBeGreaterThanOrEqual(44);
			await action.focus();
			await checkFocus(action);
		}
	});
}

test("a date that sorts the records stays, and a plain date hides", async ({ colorScheme, page }) => {
	for (const width of ["20rem", "50rem"]) {
		await openUI(page, orders(width), colorScheme);
		await expect(page.getByRole("button", { name: /Date/u })).toBeVisible();
		await expect(page.getByText("Dec 14").first()).toBeVisible();
	}
	await openUI(page, orders("14rem"), colorScheme);
	const row = page.getByRole("row", { name: /Avery/u });
	const apart = (await middle(row.getByText("Dec 14"))) - (await middle(row.getByText("$120")));
	expect(Math.abs(apart), "Date beside the amount").toBeLessThanOrEqual(2);
	await openUI(page, orders("20rem", "controls", false), colorScheme);
	await expect(page.getByText("Dec 14").first()).toBeHidden();
});

test("without the opt-in, a header with controls keeps the columns", async ({ colorScheme, page }) => {
	await openUI(page, orders("20rem", true), colorScheme);
	const cells = page.getByRole("row", { name: /Avery/u }).getByRole("cell");
	const tops = await cells.evaluateAll((all) => all.map((cell) => Math.round(cell.getBoundingClientRect().top)));
	expect(new Set(tops).size).toBe(1);
	expect(await spill(page)).toBeGreaterThan(0);
});

test("table rows center their checkbox and actions, and the last row is as tall as the others", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, orders("70rem"), colorScheme);
	const heights = [];
	for (const name of names) {
		const row = page.getByRole("row", { name: new RegExp(name, "u") });
		const line = await middle(row.getByText(name, { exact: true }));
		for (const part of [row.getByRole("checkbox"), row.locator(".baui-avatar"), row.getByRole("button")]) {
			expect(Math.abs((await middle(part)) - line)).toBeLessThanOrEqual(1.5);
		}
		heights.push((await bounds(row)).height);
	}
	expect(Math.abs((heights[0] ?? 0) - (heights[1] ?? 0))).toBeLessThanOrEqual(1);
	await openUI(page, orders("50rem"), colorScheme);
	expect(await spill(page), "The row's button stays inside a narrower table").toBeLessThanOrEqual(0);
});

test("at 200% text a narrow record keeps its parts apart and its words whole", async ({ colorScheme, page }) => {
	await openUI(page, orders("20rem"), colorScheme);
	for (const width of [375, 320]) {
		await enlarge(page, width);
		expect(await brokenWords(page.getByRole("table"))).toEqual([]);
		expect(await spill(page)).toBeLessThanOrEqual(0);
		const row = page.getByRole("row", { name: /Avery/u });
		const box = await bounds(row.getByRole("checkbox"));
		const photo = await bounds(row.locator(".baui-avatar"));
		expect(box.right <= photo.left || box.bottom <= photo.top, `Checkbox off the photo at ${String(width)}px`).toBe(
			true,
		);
	}
});

const record = (...rows: ReactNode[]) =>
	h(
		DataTable,
		{ "aria-label": "Stock", compact: "controls", scrollProps: { style: { maxInlineSize: "20rem" } } },
		...rows,
	);

const line = (cells: Record<string, ReactNode>) => {
	const parts = Object.entries(cells).map(([cell, content]) => h("td", { "data-cell": cell, key: cell }, content));
	return h("tr", null, parts);
};

test("a record without an order number starts every line at its edge", async ({ colorScheme, page }) => {
	const row = line({ primary: "City tote", secondary: "Bags", amount: "$2,400" });
	await openUI(page, record(h("tbody", null, row)), colorScheme);
	const [name, group] = await Promise.all(["City tote", "Bags"].map((text) => textBounds(page.getByText(text))));
	expect(group?.top).toBeGreaterThan(name?.top ?? 0);
	expect(group?.left).toBeCloseTo(name?.left ?? 0, 0);
});

test("a field keeps mixed text together and stays hidden when it should", async ({ colorScheme, page }) => {
	const field = (label: string, hidden: boolean, ...value: ReactNode[]) =>
		h("td", { "data-cell": "field", "data-label": label, hidden }, ...value);
	const row = h(
		"tr",
		null,
		h("th", { "data-cell": "primary" }, "City tote"),
		field("Reserved", false, h("strong", null, "12"), " of 40"),
		field("Incoming", false, "12 of 40"),
		field("Cost", true, "$20"),
		h("td", { "data-cell": "amount" }, "$2,400"),
	);
	await openUI(page, record(h("tbody", null, row)), colorScheme);
	const cell = (name: string) => textBounds(page.locator(`[data-label=${name}]`));
	const [mixed, plain, amount] = await Promise.all([
		cell("Reserved"),
		cell("Incoming"),
		textBounds(page.getByText("$2,400")),
	]);
	// Bold digits are a little wider.
	expect(Math.abs(mixed.left - plain.left), "Spaced like plain text").toBeLessThan(6);
	expect(mixed.right).toBeCloseTo(amount.right, 0);
	await expect(page.getByText("$20")).toBeHidden();
});

test("totals line up with the records above, beside their checkboxes and actions", async ({ colorScheme, page }) => {
	const row = (primary: string, amount: string, select?: ReactNode, actions?: ReactNode) =>
		line({ select, primary, amount, actions });
	const more = h(IconButton, { "aria-label": "More for City tote", variant: "quiet" }, "⋯");
	const table = record(
		h("tbody", null, row("City tote", "$2,400", check("Select City tote"), more)),
		h("tfoot", null, row("Total", "$2,400")),
	);
	await openUI(page, table, colorScheme);
	const edge = async (part: string, side: "left" | "right") => {
		const [first, last] = await Promise.all((await page.locator(`[data-cell=${part}]`).all()).map(textBounds));
		return (last?.[side] ?? 0) - (first?.[side] ?? 0);
	};
	expect(await edge("primary", "left")).toBeCloseTo(0, 0);
	expect(await edge("amount", "right")).toBeCloseTo(0, 0);
});
