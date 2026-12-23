import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge, lineCount } from "@e2e/brokenWords";
import { checkFocus, checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";
import Panel from "@/components/layout/Panel";

const openTable = async (page: Page, touch: boolean) => {
	await page.bringToFront();
	const toggle = page.locator("summary");
	if (touch) {
		await toggle.tap();
	} else {
		await toggle.click();
	}
};

test("keyboard and pointer users can inspect exact readings without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	const node = createElement(Chart, {
		...series,
		comparisonLabel: "Vergleichszeitraum der vorangegangenen Kalenderwoche",
	});
	await openUI(page, node, colorScheme);
	await page.bringToFront();
	const toggle = page.locator("summary");
	await checkTarget(toggle);
	await toggle.focus();
	await checkFocus(toggle);
	await page.keyboard.press("Space");
	await expect(page.getByRole("table", { name: series.caption })).toBeVisible();
	await checkFocus(toggle);
	await openUI(noScripts, node, colorScheme);
	await openTable(noScripts, hasTouch);
	await expect(noScripts.getByRole("rowheader", { name: "Wed" })).toBeVisible();
});

test("the table toggle shows Select's chevron in place of the browser's triangle", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await openUI(page, createElement(Chart, series), colorScheme);
	const toggle = page.locator("summary");
	await expect(toggle).not.toHaveCSS("display", "list-item");
	const mark = toggle.locator(".baui-chevron");
	expect(await chevron(mark)).toEqual({ rotate: "none", shared: true });
	await openTable(page, hasTouch);
	await expect(page.getByRole("table", { name: series.caption })).toBeVisible();
	await expect.poll(async () => (await chevron(mark)).rotate).toBe("180deg");
});

test("the table keeps dates and amounts whole at 200% text and scrolls sideways", async ({ colorScheme, page }) => {
	const data = ["Dec 1", "Dec 14"].map((label, index) => ({ comparison: 20 + index, label, value: 40 + index }));
	const formatValue = (value: number) => `USD ${String(value)},860.50`;
	await openUI(
		page,
		createElement(Panel, null, createElement(Chart, { ...series, columnLabel: "December", data, formatValue })),
		colorScheme,
	);
	await enlarge(page);
	const toggle = page.locator("summary");
	await toggle.focus();
	await toggle.evaluate((element) => {
		element.scrollIntoView({ block: "center" });
	});
	await checkFocus(toggle);
	await page.keyboard.press("Space");
	const table = page.getByRole("table", { name: series.caption });
	await expect(table).toBeVisible();
	const cells = await table.locator("tbody > tr > *").all();
	expect(Math.max(...(await Promise.all(cells.map(lineCount))))).toBe(1);
	expect(await brokenWords(table)).toEqual([]);
	const area = page.locator("details .baui-table-scroll");
	await area.focus();
	const scrolled = () => area.evaluate((element) => element.scrollLeft);
	expect(await scrolled()).toBe(0);
	await page.keyboard.press("ArrowRight");
	await expect.poll(scrolled).toBeGreaterThan(0);
});

for (const dir of ["ltr", "rtl"] as const) {
	test(`the toggle is as wide as its label, which lines up with the title (${dir})`, async ({
		colorScheme,
		page,
	}) => {
		const title = createElement("h2", null, "Power this week");
		await openUI(page, createElement(Panel, { dir }, title, createElement(Chart, series)), colorScheme);
		const toggle = page.locator("summary");
		const [heading, chart, button] = [
			inline(await bounds(page.getByRole("heading", { name: "Power this week" })), dir),
			await bounds(page.locator(".baui-chart")),
			await bounds(toggle),
		];
		const padding = await toggle.evaluate((element) =>
			Number.parseFloat(getComputedStyle(element).paddingInlineStart),
		);
		expect(inline(button, dir).start + padding).toBeCloseTo(heading.start, 0);
		expect(button.width).toBeLessThan(chart.width / 1.5);
	});
}
