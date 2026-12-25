import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { extras } from "@e2e/setups/extras";
import { headerNames, mountGrid } from "@e2e/setups/grid";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";

const parts = (page: Page) => ({
	button: page.getByRole("button", { name: "Columns" }),
	menu: page.getByRole("region", { name: "Columns" }),
});

for (const width of [1100, 390]) {
	test(`the keyboard hides and moves columns at ${String(width)}px`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width, height: 700 });
		await mountGrid(page, { colorScheme });
		const { button, menu } = parts(page);
		await button.press("Enter");
		await expect(menu).toBeVisible();
		await checkState(page);
		const room = menu.getByRole("checkbox", { name: "Room" });
		await room.press("Space");
		await expect(room).not.toBeChecked();
		await expect(page.getByRole("cell", { name: "Living room" })).toHaveCount(0);
		await room.press("Space");
		await expect(page.getByRole("cell", { name: "Living room" }).first()).toBeVisible();
		await expect(menu.getByRole("checkbox", { name: "Item" })).toBeDisabled();
		const earlier = menu.getByRole("button", { name: "Move In stock earlier" });
		await earlier.focus();
		await page.keyboard.press("Enter");
		await checkFocus(earlier);
		await expect(menu.locator("[aria-live]")).toHaveText("In stock is 2 of 3");
		expect(await headerNames(page)).toEqual(expect.arrayContaining(["Item", "In stock", "Room"]));
		await page.keyboard.press("Enter");
		await checkFocus(earlier);
		await expect(earlier).toHaveAttribute("aria-disabled", "true");
		await page.keyboard.press("Enter");
		await expect(menu.getByRole("listitem").first()).toContainText("In stock");
		await page.keyboard.press("Escape");
		await expect(menu).toBeHidden();
		await expect(button).toBeFocused();
	});
}

test("the order of the menu is the order of the table", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 700 });
	await mountGrid(page, { colorScheme });
	const { button, menu } = parts(page);
	expect(await headerNames(page)).toEqual(["Pick this page", "Item", "Room", "In stock"]);
	await button.click();
	await menu.getByRole("button", { name: "Move Item later" }).click();
	expect(await headerNames(page)).toEqual(["Pick this page", "Room", "Item", "In stock"]);
	await page.mouse.click(5, 5);
	await expect(menu).toBeHidden();
});

for (const dir of ["ltr", "rtl"]) {
	test(`the menu fits a phone and large text in ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 390, height: 700 });
		await mountGrid(page, { colorScheme, dir });
		const { button, menu } = parts(page);
		await button.click();
		const check = async (width: number) => {
			const box = await bounds(menu);
			expect(box.left).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(width);
			expect(box.bottom).toBeLessThanOrEqual(800);
			expect(await brokenWords(menu)).toEqual([]);
			for (const name of ["Move Room earlier", "Move Room later"]) {
				await checkTarget(menu.getByRole("button", { name }));
			}
		};
		await check(390);
		await enlarge(page, 375);
		await check(375);
	});
}

test("without scripts the grid has no button for the menu", async ({ colorScheme, noScripts, page }) => {
	for (const [browser, count] of [
		[noScripts, 0],
		[page, 1],
	] as const) {
		await openUI(browser, extras(), colorScheme);
		await expect(browser.getByRole("table", { name: "Items" })).toBeVisible();
		await expect(browser.getByRole("button", { name: "Columns" })).toHaveCount(count);
	}
});
