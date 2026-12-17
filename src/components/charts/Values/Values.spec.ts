import { checkTarget, chevron } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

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
	await page.keyboard.press("Space");
	await expect(page.getByRole("table", { name: series.caption })).toBeVisible();
	await expect(toggle).toBeFocused();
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
