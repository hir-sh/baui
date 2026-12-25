import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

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

test("three tiles share the whole row when no number of columns is set", async ({ colorScheme, page }) => {
	const tiles = ["Write", "Send", "Rest"].map((name) => h("span", { key: name }, name));
	const grid = h(Grid, { "aria-label": "Steps", minColumnWidth: "xs", role: "group" }, tiles);
	await page.setViewportSize({ width: 900, height: 600 });
	await openUI(page, h("div", { style: { width: "50rem" } }, grid), colorScheme);
	const row = await bounds(page.getByRole("group", { name: "Steps" }));
	const [first, last] = await Promise.all([bounds(page.getByText("Write")), bounds(page.getByText("Rest"))]);
	expect(last.top).toBe(first.top);
	expect(last.right).toBeCloseTo(row.right, 0);
});

test("the last button of every card in a row stands at the same height", async ({ colorScheme, page }) => {
	const plan = (name: string, text: string) =>
		h(Panel, { key: name }, h(Stack, null, h("p", null, text), h(Button, null, `Try ${name}`)));
	const plans = [plan("Solo", "Five invoices"), plan("Team", "Shared clients. ".repeat(12))];
	await page.setViewportSize({ width: 900, height: 700 });
	await openUI(page, h(Grid, { columns: 2 }, plans), colorScheme);
	const button = (name: string) => bounds(page.getByRole("button", { name }));
	const [solo, team] = await Promise.all([button("Try Solo"), button("Try Team")]);
	expect(solo.top).toBeCloseTo(team.top, 0);
	const text = await bounds(page.getByText("Five invoices"));
	expect(solo.top - text.bottom).toBeGreaterThan(40);
});
