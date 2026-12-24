import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { channels, series, unscaled } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

test("the first RTL tick centers on its pair of bars at the right", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, { ...series, dir: "rtl", variant: "bar" }), colorScheme);
	const positions = await page.locator(".baui-chart-bars > div").evaluateAll((groups) =>
		groups.map((group) => {
			const { left, width } = group.getBoundingClientRect();
			return left + width / 2;
		}),
	);
	const tick = await page
		.locator(".baui-chart-ticks")
		.getByText("Mon")
		.evaluate((label) => {
			const rect = label.getBoundingClientRect();
			return rect.x + rect.width / 2;
		});
	expect(positions).toHaveLength(5);
	expect(positions).toEqual(positions.toSorted((a, b) => b - a));
	expect(Math.abs((positions[0] ?? 0) - tick)).toBeLessThan(2);
});

test("the parts of a stack fill it from the zero line up, with a gap between them", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, { ...channels, max: 80, stacked: true, variant: "bar" }), colorScheme);
	const plot = await bounds(page.locator(".baui-chart-plot"));
	const stack = page.locator(".baui-chart-stack").first();
	const box = await bounds(stack);
	expect(box.bottom).toBeCloseTo(plot.bottom, 0);
	expect(box.height / plot.height).toBeCloseTo(60 / 80, 2);
	// Distances from the end of the stack at zero, in the order of the series.
	const parts = await stack.evaluate((root) => {
		const { bottom } = root.getBoundingClientRect();
		return Array.from(root.children, (part) => {
			const { height, top } = part.getBoundingClientRect();
			return { height, start: bottom - top - height };
		});
	});
	const room = box.height - 4;
	const heights = [30, 20, 10].map((amount) => (room * amount) / 60);
	expect(parts).toHaveLength(heights.length);
	let start = 0;
	for (const [index, height] of heights.entries()) {
		expect(parts[index]?.start, `Part ${String(index)} starts past the gap`).toBeCloseTo(start, 0);
		expect(parts[index]?.height).toBeCloseTo(height, 0);
		start += height + 2;
	}
	expect(start - 2, "The last part ends with the stack").toBeCloseTo(box.height, 0);
});

test("bars of several series keep their width and place where one is missing", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, { ...channels, variant: "bar" }), colorScheme);
	const slot = async (index: number) => {
		const root = page.locator(".baui-chart-bars > div").nth(index);
		const { left } = await bounds(root);
		const boxes = await Promise.all((await root.locator(".baui-chart-fill").all()).map(bounds));
		return boxes.map((box) => ({ start: box.left - left, width: box.width }));
	};
	const [monday, tuesday] = await Promise.all([slot(0), slot(1)]);
	expect([monday.length, tuesday.length]).toEqual([3, 2]);
	for (const [index, bar] of tuesday.entries()) {
		expect(monday[index]?.start).toBeCloseTo(bar.start, 0);
		expect(monday[index]?.width).toBeCloseTo(bar.width, 0);
	}
});

test("grouped bars keep one width and one gap in a narrow chart", async ({ colorScheme, page }) => {
	const data = Array.from({ length: 14 }, (_, index) => ({
		label: String(index),
		values: { online: 50, shop: 40, market: 30 },
	}));
	const chart = createElement(Chart, { ...channels, data, style: { inlineSize: "18rem" }, variant: "bar" });
	await openUI(page, chart, colorScheme);
	const sizes = await page.locator(".baui-chart-bars > div").evaluateAll((slots) =>
		slots.map((slot) => {
			const boxes = Array.from(slot.children, (bar) => bar.getBoundingClientRect());
			const gaps = boxes.slice(1).map((box, index) => box.left - (boxes[index]?.right ?? 0));
			return [...boxes.map(({ width }) => width), ...gaps].map((size) => Math.round(size * 10) / 10).join(" ");
		}),
	);
	expect(sizes).toHaveLength(14);
	expect(new Set(sizes).size, sizes.join(", ")).toBe(1);
	expect(sizes[0]).toMatch(/^(?<width>[1-9]) \k<width> \k<width> (?<gap>[1-9]) \k<gap>$/u);
});

test("a bar cut off by the scale prints with its gap", async ({ colorScheme, page }) => {
	const data = [400, 100, -102].map((value, index) => ({ label: `Day ${String(index + 1)}`, value }));
	await openUI(page, createElement(Chart, { ...unscaled, data, max: 100, min: -100, variant: "bar" }), colorScheme);
	await expect(page.locator(".baui-chart-cut")).toHaveCount(2);
	for (const cut of await page.locator(".baui-chart-cut").all()) {
		await expect(cut).toHaveCSS("border-radius", "0px");
	}
	// Browsers leave a background out in print without this setting.
	for (const mark of await page.locator(".baui-chart-bars > div > span").all()) {
		await expect(mark).toHaveCSS("print-color-adjust", "exact");
	}
});
