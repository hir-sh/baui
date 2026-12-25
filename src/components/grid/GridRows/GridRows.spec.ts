import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { columns, extras } from "@e2e/setups/extras";
import { mountGrid } from "@e2e/setups/grid";
import { openUI } from "@e2e/ui";

for (const [layout, width] of [
	["a table", 1100],
	["records", 390],
] as const) {
	test(`a row of ${layout} opens and closes in place by keyboard and with a press`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width, height: 900 });
		await mountGrid(page, { colorScheme });
		const button = page.getByRole("button", { name: "More about A1" });
		const detail = page.getByText("A1 stands in the living room");
		await expect(detail).toHaveCount(0);
		await expect(button).toHaveAttribute("aria-expanded", "false");
		await checkTarget(button);
		await button.focus();
		await page.keyboard.press("Enter");
		await checkFocus(button);
		await expect(button).toHaveAttribute("aria-expanded", "true");
		await checkState(page);
		const row = page.getByRole("row", { name: /Kitchen/u }).first();
		const box = await bounds(detail);
		expect(box.top).toBeGreaterThan((await bounds(button)).bottom - 1);
		expect(box.bottom).toBeLessThan((await bounds(row)).top);
		const controls = await button.getAttribute("aria-controls");
		await expect(page.locator(`[id="${String(controls)}"]`)).toContainText("A1 stands in the living room");
		await button.click();
		await expect(detail).toHaveCount(0);
		await expect(page.getByRole("button", { name: "More about A2" })).toHaveCount(0);
	});
}

for (const dir of ["ltr", "rtl"]) {
	test(`a detail is as wide as the header, also with large text on a phone, in ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 1100, height: 900 });
		await mountGrid(page, { colorScheme, dir, props: 'defaultExpanded: ["A1", "A3"]' });
		const tile = page.locator('[data-cell="detail"] > *').first();
		const box = inline(await bounds(tile), dir);
		const first = inline(await bounds(page.getByRole("checkbox", { name: "Pick A1" })), dir);
		const table = inline(await bounds(page.getByRole("table")), dir);
		expect(Math.abs(box.start - first.start), "Starts with the row's text").toBeLessThanOrEqual(1);
		expect(Math.abs(box.start - table.start - (table.end - box.end)), "Even at both ends").toBeLessThanOrEqual(1);
		await enlarge(page, 375);
		await expect(tile).toBeVisible();
		expect(await brokenWords(tile)).toEqual([]);
		await checkState(page);
	});
}

test("without scripts every detail shows, and nothing waits for a press", async ({ colorScheme, noScripts, page }) => {
	const totals = columns.map((column) => ({ ...column, footer: column.id === "id" ? "Total" : "300" }));
	await noScripts.setViewportSize({ width: 1100, height: 900 });
	await openUI(noScripts, extras({ columns: totals }), colorScheme);
	await expect(noScripts.getByText("A1 stands in the living room")).toBeVisible();
	await expect(noScripts.getByText("A3 stands in the garden")).toBeVisible();
	await expect(noScripts.getByRole("button", { name: /More about/u })).toHaveCount(0);
	await expect(noScripts.getByRole("checkbox")).toHaveCount(0);
	const total = await bounds(noScripts.getByRole("rowheader", { name: "Total" }));
	const first = await bounds(noScripts.getByRole("rowheader", { name: "A1" }));
	expect(total.left, "Totals stay below their columns").toBeCloseTo(first.left, 0);
	expect(total.width).toBeCloseTo(first.width, 0);
	// The same page while its scripts load.
	await openUI(page, extras(), colorScheme);
	await expect(page.getByText("A1 stands in the living room")).toBeHidden();
	await expect(page.getByRole("button", { name: "More about A1" })).toBeVisible();
	await expect(page.getByRole("checkbox")).toHaveCount(6);
});
