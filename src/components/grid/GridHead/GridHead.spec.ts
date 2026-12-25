import { bounds, inline } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountGrid } from "@e2e/setups/grid";

for (const dir of ["ltr", "rtl"]) {
	for (const width of [1100, 390]) {
		test(`the checkbox and the menu frame the names above the rows at ${String(width)}px in ${dir}`, async ({
			colorScheme,
			page,
		}) => {
			await page.setViewportSize({ width, height: 800 });
			await mountGrid(page, { colorScheme, dir });
			const box = async (name: string, role: "button" | "checkbox" = "checkbox") => {
				const control = page.getByRole(role, { name, exact: true });
				return inline(await bounds(control), dir);
			};
			// People press the label around a checkbox.
			await checkTarget(page.locator("label", { hasText: "Pick this page" }));
			await checkTarget(page.getByRole("button", { name: "Columns" }));
			const [every, one] = [await box("Pick this page"), await box("Pick A1")];
			expect(Math.abs(every.start + every.end - one.start - one.end) / 2).toBeLessThanOrEqual(1);
			const [menu, more] = [await box("Columns", "button"), await box("More about A1", "button")];
			expect(Math.abs(menu.start + menu.end - more.start - more.end) / 2).toBeLessThanOrEqual(8);
			for (const name of ["Item", "In stock"]) {
				const sort = await box(name, "button");
				expect(sort.start, `${name} after the checkbox`).toBeGreaterThanOrEqual(every.end - 1);
			}
		});
	}
}

test("the checkbox above the rows picks the page, shows a part of it and clears it", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await mountGrid(page, { colorScheme });
	const every = page.getByRole("checkbox", { name: "Pick this page" });
	const mixed = () => every.evaluate((box: HTMLInputElement) => box.indeterminate);
	await page.getByRole("checkbox", { name: "Pick A2" }).press("Space");
	expect(await mixed()).toBe(true);
	await expect(every).not.toBeChecked();
	await every.press("Space");
	await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(6);
	expect(await mixed()).toBe(false);
	await page.getByRole("button", { name: "Next page" }).click();
	await expect(every).not.toBeChecked();
	await expect(page.getByRole("group", { name: "5 picked" })).toBeVisible();
	await page.getByRole("button", { name: "Previous page" }).click();
	await expect(every).toBeChecked();
	await every.press("Space");
	await expect(page.getByRole("checkbox", { checked: true })).toHaveCount(0);
});
