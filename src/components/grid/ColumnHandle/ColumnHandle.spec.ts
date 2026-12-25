import { bounds, inline } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { dragBy, mountGrid } from "@e2e/setups/grid";
import type { Locator, Page } from "@playwright/test";

test.beforeEach(({ page }) => page.setViewportSize({ width: 1100, height: 700 }));

const line = (page: Page, column: string) => page.getByRole("separator", { name: `Width of ${column}` });

const edges = async (page: Page, dir: string) => {
	const end = async (part: Locator) => inline(await bounds(part), dir).end;
	const cell = (name: string) => end(page.getByRole("columnheader", { name }));
	const cells: [number, number, number] = [await cell("Item"), await cell("Room"), await cell("In stock")];
	return { cells, end: await end(page.getByRole("table")) };
};

// Widths are whole pixels, so an edge can land beside the pointer by less than one.
const offBy = (actual: number[], expected: number[]) =>
	Math.max(...expected.map((value, index) => Math.abs((actual[index] ?? Infinity) - value)));

for (const [dir, forward] of [
	["ltr", 1],
	["rtl", -1],
] as const) {
	test(`the edge of a column follows the pointer, and the others stay, in ${dir}`, async ({ colorScheme, page }) => {
		await mountGrid(page, { colorScheme, dir });
		const before = await edges(page, dir);
		await dragBy(line(page, "Item"), 60 * forward);
		const wider = await edges(page, dir);
		expect(offBy(wider.cells, [before.cells[0] + 60, before.cells[1] + 60, before.cells[2]])).toBeLessThanOrEqual(
			1,
		);
		expect(offBy([wider.end], [before.end])).toBeLessThanOrEqual(1);
		await dragBy(line(page, "Room"), -40 * forward);
		const narrower = await edges(page, dir);
		expect(offBy(narrower.cells, [wider.cells[0], wider.cells[1] - 40, wider.cells[2]])).toBeLessThanOrEqual(1);
	});
}

test("arrow keys, Enter and a double press set the width of a column", async ({ colorScheme, page }) => {
	await mountGrid(page, { colorScheme });
	const item = page.getByRole("columnheader", { name: "Item" });
	const control = line(page, "Item");
	const { width } = await bounds(item);
	await expect(control).toHaveAttribute("aria-valuenow", String(Math.round(width)));
	await page.getByRole("button", { name: "Item" }).focus();
	await page.keyboard.press("Tab");
	await checkFocus(control);
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("ArrowRight");
	await expect(control).toHaveAttribute("aria-valuenow", String(Math.round(width) + 32));
	expect((await bounds(item)).width).toBeCloseTo(width + 32, 0);
	await page.keyboard.press("ArrowLeft");
	await expect(control).toHaveAttribute("aria-valuenow", String(Math.round(width) + 16));
	await page.keyboard.press("Enter");
	await expect.poll(async () => (await bounds(item)).width).toBeCloseTo(width, 0);
	await dragBy(control, 50);
	expect((await bounds(item)).width).toBeCloseTo(width + 50, 0);
	await control.dblclick();
	await expect.poll(async () => (await bounds(item)).width).toBeCloseTo(width, 0);
});

test("Escape puts back the width from before a drag", async ({ colorScheme, page }) => {
	await mountGrid(page, { colorScheme });
	const item = page.getByRole("columnheader", { name: "Item" });
	const { width } = await bounds(item);
	await dragBy(line(page, "Item"), 80, false);
	expect((await bounds(item)).width).toBeCloseTo(width + 80, 0);
	await page.keyboard.press("Escape");
	expect((await bounds(item)).width).toBeCloseTo(width, 0);
	await page.mouse.up();
	expect((await bounds(item)).width).toBeCloseTo(width, 0);
});

test("the line is calm, wide enough to grab and leaves the sort button free", async ({ colorScheme, page }) => {
	await mountGrid(page, { colorScheme });
	const control = line(page, "Item");
	// Forced colors drop a gradient unless its rule keeps it, so this reads what the browser paints.
	const paint = () => control.evaluate((part) => getComputedStyle(part).backgroundImage);
	const none = /none|rgba\(0, 0, 0, 0\)/u;
	await page.mouse.move(5, 5);
	expect(await paint()).toMatch(none);
	expect((await bounds(control)).width).toBeGreaterThanOrEqual(24);
	const sort = page.getByRole("button", { name: "Item" });
	await sort.hover();
	expect(await paint()).not.toMatch(none);
	await sort.click();
	await expect(page.getByRole("columnheader", { name: "Item" })).toHaveAttribute("aria-sort", "ascending");
});

test("columns grow with the text, and records have no lines", async ({ colorScheme, page }) => {
	await mountGrid(page, { colorScheme, props: "defaultColumnWidths: { id: 200, kind: 160 }," });
	const item = page.getByRole("columnheader", { name: "Item" });
	expect((await bounds(item)).width).toBeCloseTo(200, 0);
	await page.addStyleTag({ content: "html { font-size: 125% }" });
	expect((await bounds(item)).width).toBeCloseTo(250, 0);
	await expect(line(page, "Item")).toHaveAttribute("aria-valuenow", "200");
	await page.setViewportSize({ width: 390, height: 700 });
	await expect(page.getByRole("separator")).toHaveCount(0);
	const sort = page.getByRole("button", { name: "Item" });
	await expect(sort).toBeVisible();
	expect((await bounds(item)).width, "Only as wide as its button").toBeLessThan(120);
});

test("a date that sorts nothing still hides on narrow screens when its width can change", async ({
	colorScheme,
	page,
}) => {
	await mountGrid(page, {
		colorScheme,
		props: `columns: [
			{ id: "id", header: "Item", rowHeader: true, slot: "primary", sortable: true, value: ({ id }) => id },
			{ id: "added", header: "Added", slot: "date", value: () => "14 Dec" },
			{ id: "units", header: "In stock", slot: "amount", sortable: true, value: ({ units }) => units },
		],`,
	});
	const added = page.getByText("14 Dec").first();
	await expect(line(page, "Added")).toBeVisible();
	await expect(added).toBeVisible();
	for (const width of [800, 390]) {
		await page.setViewportSize({ width, height: 700 });
		await expect(page.getByRole("row", { name: /A1/u })).toBeVisible();
		await expect(added, `${String(width)}px`).toBeHidden();
	}
});
