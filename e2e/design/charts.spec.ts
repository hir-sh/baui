import { bounds } from "@e2e/bounds";
import { enlarge, lineCount } from "@e2e/brokenWords";
import { contrast, distance } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Chart from "@/components/charts/Chart";
import Panel from "@/components/layout/Panel";

import { series, unscaled } from "../../tests/chartData";

const months = ["January", "February", "March", "April", "May", "June", "July", "August"];
const year = months.map((label, index) => ({ comparison: 118_000 + index, label, value: 124_800 + index }));
const surfaces = [{}, { variant: "hero" }, { tone: "peach" }] as const;

test("grid lines stay faint and the series clear on every panel", async ({ page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await page.emulateMedia({ contrast: "no-preference", forcedColors: "none" });
	for (const theme of ["light", "dark"]) {
		for (const surface of surfaces) {
			const name = `${JSON.stringify(surface)} in ${theme}`;
			await openUI(page, h(Panel, surface, h(Chart, { ...series, data: year })), theme);
			const line = await bounds(page.locator(".baui-chart-axis div").nth(1));
			const fill = await painted(page, line.left + 3, line.bottom + 8);
			const grid = await painted(page, line.left + 3, line.bottom - 1);
			expect(distance(grid, fill), `Grid on ${name}`).toBeGreaterThan(8);
			expect(contrast(grid, fill), `Grid on ${name}`).toBeLessThan(1.4);
			const colors = await page
				.locator(".baui-chart-lines .baui-chart-line")
				.evaluateAll((lines) => lines.map((one) => getComputedStyle(one).stroke));
			for (const color of colors) {
				expect(contrast(color, fill), `Series on ${name}`).toBeGreaterThan(2.6);
			}
			const area = page.locator(".baui-chart-lines linearGradient stop").first();
			const shade = await area.evaluate((stop) => getComputedStyle(stop).stopColor);
			expect(colors, `The area on ${name} has the color of its line`).toContain(shade);
		}
	}
});

test("a panel inside a hero panel draws its chart as on the page", async ({ colorScheme, page }) => {
	const chart = h(Chart, { ...series, data: year });
	const strokes = async () =>
		page
			.locator(".baui-chart-lines .baui-chart-line")
			.evaluateAll((lines) => lines.map((one) => getComputedStyle(one).stroke));
	await openUI(page, h(Panel, null, chart), colorScheme);
	const plain = await strokes();
	await openUI(page, h(Panel, { variant: "hero" }, h(Panel, null, chart)), colorScheme);
	expect(await strokes()).toEqual(plain);
});

test("a wide readout stays on the page of a phone with large text", async ({ colorScheme, page }) => {
	await openUI(page, h(Panel, null, h(Chart, { ...series, data: year })), colorScheme);
	await enlarge(page, 320);
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("dates that the chart picks stay whole on a phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await openUI(page, h(Panel, null, h(Chart, { ...series, data: year })), colorScheme);
	const dates = await page.locator(".baui-chart-ticks span:visible").all();
	expect(dates.length).toBeGreaterThan(1);
	for (const date of dates) {
		expect(await lineCount(date), await date.innerText()).toBe(1);
	}
});

test("the days of a week stand apart on every phone, from the first to the last", async ({ colorScheme, page }) => {
	const data = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, value) => ({ label, value }));
	await openUI(page, h(Panel, null, h(Chart, { ...unscaled, data })), colorScheme);
	const days = page.locator(".baui-chart-ticks span:visible");
	for (const width of [320, 360, 390, 430, 560]) {
		await page.setViewportSize({ width, height: 700 });
		await expect(days.first()).toHaveText("Mon");
		await expect(days.last()).toHaveText("Sun");
		const boxes = await Promise.all((await days.all()).map(bounds));
		const gaps = boxes.slice(1).map((box, index) => box.left - (boxes[index]?.right ?? 0));
		expect(Math.min(...gaps), `At ${String(width)}px`).toBeGreaterThan(6);
	}
	await expect(days).toHaveCount(7);
});

test("more than seven chosen dates keep the first and the last one on a phone", async ({ colorScheme, page }) => {
	const data = year.map(({ label, value }) => ({ label: label.slice(0, 3), tick: "major" as const, value }));
	await openUI(page, h(Panel, null, h(Chart, { ...unscaled, data })), colorScheme);
	const dates = page.locator(".baui-chart-ticks span:visible");
	for (const width of [280, 320, 390]) {
		await page.setViewportSize({ width, height: 700 });
		await expect(dates.first()).toHaveText("Jan");
		await expect(dates.last()).toHaveText("Aug");
	}
});
