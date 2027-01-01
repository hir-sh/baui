import { bounds } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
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

/** The color of a shadow that is an edge inside its box. */
const edgeColor = (look = "") => /^(?<color>.+?) 0px 0px 0px [\d.]+px inset/u.exec(look)?.groups?.["color"] ?? "";

test("the bars of the time before step back behind the others in both themes", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	for (const theme of ["light", "dark"]) {
		await openUI(page, createElement(Chart, { ...series, legend: true, variant: "bar" }), theme);
		const panel = await page.locator("main").evaluate((main) => getComputedStyle(main).backgroundColor);
		const marks = page.locator(".baui-chart-bars .baui-chart-fill");
		const now = await bounds(marks.and(page.locator('[data-comparison="false"]')).nth(2));
		const before = await bounds(marks.and(page.locator('[data-comparison="true"]')).nth(2));
		const inside = await painted(page, (before.left + before.right) / 2, (before.top + before.bottom) / 2);
		const solid = await painted(page, (now.left + now.right) / 2, (now.top + now.bottom) / 2);
		expect(contrast(inside, panel), `The fill in ${theme}`).toBeGreaterThan(1.2);
		expect(contrast(inside, panel), `The fill in ${theme}`).toBeLessThan(contrast(solid, panel) / 2);
		const looks = await page.locator('.baui-chart-fill[data-comparison="true"]').evaluateAll((fills) =>
			fills.map((mark) => {
				const { backgroundColor, boxShadow } = getComputedStyle(mark);
				return [boxShadow, backgroundColor].join("|");
			}),
		);
		expect(new Set(looks).size, "The sample in the legend looks like the bars").toBe(1);
		expect(looks[0], "No grid line shows through").not.toContain("/");
		expect(contrast(edgeColor(looks[0]), panel), `The edge in ${theme}`).toBeGreaterThanOrEqual(3);
	}
});

test("the bars of the time before keep their full color where color may not be enough", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, createElement(Chart, { ...series, variant: "bar" }), "light");
	const mark = page.locator('.baui-chart-bars [data-comparison="true"]').first();
	const edge = edgeColor(await mark.evaluate((bar) => getComputedStyle(bar).boxShadow));
	await expect(mark).not.toHaveCSS("background-color", edge);
	for (const media of [{ contrast: "more" }, { media: "print" }] as const) {
		await page.emulateMedia({ contrast: "no-preference", media: "screen", ...media });
		await expect(mark).toHaveCSS("background-color", edge);
	}
});

test("a zero in the time before paints nothing", async ({ page }) => {
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(page, createElement(Chart, { ...series, variant: "bar" }), "light");
	const marks = page.locator('.baui-chart-bars [data-comparison="true"]');
	// The bar of Friday has no height, the one of Thursday shows that the comparison finds a bar at all.
	for (const [index, paints] of [true, false].entries()) {
		const mark = marks.nth(3 + index);
		const { bottom, left, width } = await bounds(mark);
		const clip = { x: left, y: bottom - 6, width, height: 10 };
		const shown = await page.screenshot({ clip });
		await mark.evaluate((bar: HTMLElement) => {
			bar.style.visibility = "hidden";
		});
		expect((await page.screenshot({ clip })).equals(shown)).toBe(!paints);
	}
});
