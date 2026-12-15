import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Grid from "./Grid";

test("fits one automatic column or two equal fixed columns in a narrow container", async ({ colorScheme, page }) => {
	const automatic = h(Grid, null, h("span", null, "Sales"), h("span", null, "Returns"));
	const fixed = h(Grid, { columns: 2 }, h("span", null, "Open"), h("span", null, "Closed"));
	await openUI(page, h("div", { style: { maxWidth: "20rem" } }, automatic, fixed), colorScheme);
	const tile = (label: string) => bounds(page.getByText(label));
	const [sales, returns, open, closed] = await Promise.all([
		tile("Sales"),
		tile("Returns"),
		tile("Open"),
		tile("Closed"),
	]);
	expect(returns.top).toBeGreaterThan(sales.bottom);
	expect(open.top).toBe(closed.top);
	expect(open.width).toBeCloseTo(closed.width, 0);
	expect(closed.left).toBeGreaterThan(open.right);
});

test("treats columns as a maximum and drops one before a column gets narrower than its minimum", async ({
	colorScheme,
	page,
}) => {
	const grid = (label: string, columns: 1 | 2, minColumnWidth: "xs" | "md") =>
		h(
			Grid,
			{ columns, minColumnWidth },
			["A", "B", "C"].map((name) => h("span", { key: name }, `${label} ${name}`)),
		);
	const grids = [grid("Pair", 2, "xs"), grid("Wide", 2, "md"), grid("Single", 1, "xs")];
	await openUI(page, h("div", { style: { maxWidth: "18rem" } }, ...grids), colorScheme);
	const tile = (text: string) => bounds(page.getByText(text));
	const [pairA, pairB, pairC] = await Promise.all([tile("Pair A"), tile("Pair B"), tile("Pair C")]);
	expect(pairA.top).toBe(pairB.top);
	expect(pairC.top).toBeGreaterThan(pairA.bottom);
	expect(pairA.width).toBeCloseTo(pairB.width, 0);
	for (const label of ["Wide", "Single"]) {
		const [first, second] = await Promise.all([tile(`${label} A`), tile(`${label} B`)]);
		expect(second.top).toBeGreaterThan(first.bottom);
		expect(second.left).toBe(first.left);
	}
});

test("keeps tile widths of the most columns in a wide container, even with fewer tiles", async ({
	colorScheme,
	page,
}) => {
	const grid = (label: string, columns: 2 | 4, count: number) =>
		h(
			Grid,
			{ "aria-label": label, columns, minColumnWidth: "xs", role: "group" },
			["A", "B", "C"].slice(0, count).map((name) => h("span", { key: name }, `${label} ${name}`)),
		);
	await page.setViewportSize({ width: 800, height: 600 });
	await openUI(page, h("div", { style: { maxWidth: "40rem" } }, grid("Two", 2, 3), grid("Four", 4, 2)), colorScheme);
	const tile = (text: string) => bounds(page.getByText(text));
	const [twoA, twoB, twoC, fourA, fourB] = await Promise.all([
		tile("Two A"),
		tile("Two B"),
		tile("Two C"),
		tile("Four A"),
		tile("Four B"),
	]);
	expect(twoB.top).toBe(twoA.top);
	expect(twoC.top).toBeGreaterThan(twoA.bottom);
	const gap = fourB.left - fourA.right;
	const width = (await bounds(page.getByRole("group", { name: "Four" }))).width;
	expect(fourA.width).toBeCloseTo((width - 3 * gap) / 4, 0);
});
