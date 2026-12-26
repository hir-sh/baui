import { bounds, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { mountGrid } from "@e2e/setups/grid";
import type { Page } from "@playwright/test";

const parts = (page: Page) => ({
	bar: page.getByRole("group", { name: /picked/u }),
	every: page.getByRole("checkbox", { name: "Pick this page" }),
	row: (name: string) => page.getByRole("checkbox", { name, exact: true }),
});

for (const width of [1100, 390]) {
	test(`picked rows bring a bar that keeps the rows reachable at ${String(width)}px`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width, height: 600 });
		await mountGrid(page, { colorScheme, props: "pageSize: 25" });
		const { bar, row } = parts(page);
		await expect(bar).toHaveCount(0);
		await row("Pick A1").press("Space");
		await expect(bar).toBeInViewport({ ratio: 1 });
		await checkState(page);
		for (const name of ["Pick A9", "Pick A17", "Pick A25"]) {
			await row(name).focus();
			await expect(row(name)).toBeInViewport({ ratio: 1 });
			const [box, over] = [await bounds(row(name)), await bounds(bar)];
			expect(box.bottom, `${name} above the bar`).toBeLessThanOrEqual(over.top);
		}
		await page.evaluate(() => {
			scrollTo(0, document.documentElement.scrollHeight);
		});
		expect((await bounds(page.getByRole("table"))).bottom).toBeLessThanOrEqual((await bounds(bar)).top + 1);
	});
}

test("the focus stays in the grid when the bar changes and leaves", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1100, height: 800 });
	await mountGrid(page, { colorScheme });
	const { bar, every, row } = parts(page);
	await every.press("Space");
	await expect(page.getByRole("group", { name: "5 picked" })).toBeVisible();
	await bar.getByRole("button", { name: "Pick all 25" }).press("Enter");
	await expect(page.getByRole("group", { name: "25 picked" })).toBeVisible();
	const clear = bar.getByRole("button", { name: "Clear" });
	await checkFocus(clear);
	await page.keyboard.press("Enter");
	await expect(bar).toHaveCount(0);
	await expect(every).toBeFocused();
	await row("Pick A2").press("Space");
	await bar.getByRole("button", { name: "Pack" }).press("Enter");
	await expect(bar).toHaveCount(0);
	await expect(every).toBeFocused();
});

for (const dir of ["ltr", "rtl"]) {
	test(`the bar fits a phone and large text in ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize({ width: 390, height: 800 });
		await mountGrid(page, { colorScheme, dir, props: 'defaultSelected: ["A1", "A2", "A3", "A4", "A5"]' });
		const { bar } = parts(page);
		const check = async (width: number) => {
			const box = await bounds(bar);
			expect(box.left).toBeGreaterThanOrEqual(0);
			expect(box.right).toBeLessThanOrEqual(width);
			expect(box.height, "Rows stay in view").toBeLessThanOrEqual(400);
			expect(await brokenWords(bar)).toEqual([]);
			for (const name of ["Pick all 25", "Clear", "Pack"]) {
				await checkTarget(bar.getByRole("button", { name }));
			}
		};
		await check(390);
		await enlarge(page, 375);
		await check(375);
	});
}

for (const dir of ["ltr", "rtl"]) {
	test(`the count and the last button keep their space to the ends of the bar in ${dir}`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 1100, height: 700 });
		await mountGrid(page, { colorScheme, dir });
		const { bar, row } = parts(page);
		await row("Pick A1").press("Space");
		const [box, count, last] = await Promise.all([
			bounds(bar),
			textBounds(bar.getByText(/picked/u)),
			bounds(bar.getByRole("button").last()),
		]);
		const [ends, text, button] = [inline(box, dir), inline(count, dir), inline(last, dir)];
		const [before, after] = [text.start - ends.start, ends.end - button.end];
		// Text needs more room to the round corner than a round button. A border adds the same to both.
		expect(after, "Space after the last button").toBeGreaterThan(11.5);
		expect(before - after, "More space before the count").toBeCloseTo(12, 0);
	});
}

const inShell = (inside: string) => `
	import { extras } from "./e2e/setups/extras";
	import { ActionBar, Button, Dialog, Navbar, NavbarLink, Shell } from "./src";
	render(h(Shell, null, h(Navbar, { "aria-label": "Main", position: "bottom" }, h(NavbarLink, { href: "#" }, "Home")), ${inside}));
`;

test("on a phone the bar stands above the actions of the page", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const actions = 'h(ActionBar, null, h(Button, null, "Save"))';
	await mountUI(page, inShell(`h("div", null, ${actions}, extras())`), colorScheme);
	const { bar, row } = parts(page);
	await row("Pick A1").press("Space");
	await bar.getByRole("button", { name: "Pack" }).click();
	await expect(bar).toHaveCount(0);
	await page.getByRole("button", { name: "Save" }).click();
});

test("rows picked in a closed dialog leave the navigation of a phone in place", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const opener = 'h(Button, { command: "show-modal", commandfor: "items" }, "Show items")';
	await mountUI(
		page,
		inShell(`h("div", null, ${opener}, h(Dialog, { "aria-label": "Items", id: "items" }, extras()))`),
		colorScheme,
	);
	const dock = page.getByRole("link", { name: "Home" });
	await expect(dock).toBeVisible();
	await page.getByRole("button", { name: "Show items" }).click();
	const { bar, row } = parts(page);
	await row("Pick A5").press("Space");
	await expect(bar).toBeInViewport({ ratio: 1 });
	await page.getByRole("dialog").evaluate((dialog) => {
		dialog.scrollTo(0, dialog.scrollHeight);
	});
	const last = page.getByRole("button", { name: "Next page" });
	expect((await bounds(last)).bottom, "The end of the sheet stands above the bar").toBeLessThanOrEqual(
		(await bounds(bar)).top,
	);
	await page.keyboard.press("Escape");
	await expect(dock).toBeVisible();
});

test("the bar stands above a Navbar at the bottom of a wide screen, and at the end of a dialog", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1100, height: 700 });
	const grid = 'extras({ pageSize: 25, defaultSelected: ["A1"] })';
	await mountUI(page, inShell(grid), colorScheme);
	const { bar, row } = parts(page);
	const dock = await bounds(page.getByRole("navigation", { name: "Main" }));
	expect((await bounds(bar)).bottom).toBeLessThanOrEqual(dock.top);
	for (const name of ["Pick A9", "Pick A17"]) {
		await row(name).focus();
		expect((await bounds(row(name))).bottom, name).toBeLessThanOrEqual((await bounds(bar)).top);
	}
	const bars = `h(ActionBar, { sticky: true }, h("span", null, "2 changes"), h(Button, null, "Save"))`;
	for (const [content, name] of [
		[grid, ".baui-grid-bar"],
		[`h("div", null, h("div", { style: { blockSize: 1200 } }), ${bars})`, ".baui-action-bar"],
	] as const) {
		await mountUI(
			page,
			inShell(`h(Dialog, { "aria-label": "Items", modal: true, open: true }, ${content})`),
			colorScheme,
		);
		const [sheet, stuck] = await Promise.all([bounds(page.getByRole("dialog")), bounds(page.locator(name))]);
		expect(sheet.bottom - stuck.bottom, `${name} with the padding of the dialog`).toBeLessThan(52);
	}
});
