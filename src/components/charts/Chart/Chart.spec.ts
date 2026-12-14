import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "./Chart";

test("a narrow overview simplifies the plot and keeps every value in reach", async ({ colorScheme, page }) => {
	await openUI(
		page,
		createElement(Chart, { ...series, overview: true, style: { maxInlineSize: "18rem" } }),
		colorScheme,
	);
	const chart = page.getByRole("figure", { name: series.summary });
	await expect(chart.locator(".baui-chart-line")).toBeVisible();
	await expect(chart.locator(".baui-chart-comparison")).toBeHidden();
	await expect(chart.locator(".baui-chart-peak b")).toBeHidden();
	await expect(chart.locator(".baui-chart-ticks span:visible")).toHaveText(["Mon", "Fri"]);
	await chart.locator("summary").click();
	await expect(chart.getByRole("rowheader")).toHaveCount(5);
	await expect(chart.getByRole("cell", { name: "140 W", exact: true })).toBeVisible();
});

test("the legend follows the visible series in a narrow bar overview", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 768, height: 800 });
	await openUI(
		page,
		createElement(Chart, {
			...series,
			overview: true,
			variant: "bar",
			legend: true,
			style: { maxInlineSize: "18rem" },
		}),
		colorScheme,
	);
	const key = page.locator("figcaption");
	await expect(key.getByText(series.comparisonLabel)).toBeVisible();
	await expect(page.locator(".baui-chart-bars")).toBeVisible();
	await page.setViewportSize({ width: 390, height: 844 });
	await expect(key).toBeHidden();
	await expect(page.locator(".baui-chart-bars")).toBeHidden();
});

test("a wide phone still shows one trend and exposes the details link on focus", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 623, height: 880 });
	await openUI(page, createElement(Chart, { ...series, detailsHref: "#readings", overview: true }), colorScheme);
	const chart = page.getByRole("figure", { name: series.summary });
	const link = chart.getByRole("link", { name: series.detailsLabel });
	await expect(chart.locator(".baui-chart-line")).toBeVisible();
	await expect(chart.locator(".baui-chart-comparison")).toBeHidden();
	await expect(chart.locator(".baui-chart-peak b")).toBeHidden();
	await expect(chart.locator(".baui-chart-plot")).toHaveCSS("height", "200px");
	await link.focus();
	await expect(link).toBeFocused();
	await expect(link).toHaveCSS("clip-path", "none");
	await page.setViewportSize({ width: 624, height: 880 });
	await expect(chart.locator(".baui-chart-comparison")).toBeVisible();
	await expect(chart.locator(".baui-chart-peak b")).toBeVisible();
});
