import { bounds, inline } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement } from "react";

import Panel from "@/components/layout/Panel";

import Heatmap from "./Heatmap";

const labels = {
	caption: "Orders by weekday and hour",
	columnLabel: "Hour",
	detailsLabel: "View amounts",
	summary: "Most orders come in on Friday.",
	valueLabel: "Orders",
};
const hours = Array.from({ length: 24 }, (_, hour) => hour);
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const week = {
	...labels,
	columns: hours.map((hour) => `${String(hour)}:00`),
	data: days.map((label, day) => ({
		label,
		tickLabel: label.slice(0, 3),
		values: hours.map((hour) => ((day + 1) * hour) % 40),
	})),
};

const mount = (page: Page, colorScheme: string | null, props: object = {}) =>
	mountUI(
		page,
		`import Heatmap from "./src/components/charts/Heatmap";
		render(h(Heatmap, ${JSON.stringify({ ...week, ...props })}));`,
		colorScheme,
	);

const cell = (page: Page, row: number, column: number) =>
	page.locator(".baui-chart-scrub > span").nth(row * week.columns.length + column);
const mark = (page: Page) => page.locator(".baui-heatmap-mark");
const tip = (page: Page) => page.locator(".baui-chart-readout .baui-tooltip");

for (const dir of ["ltr", "rtl"]) {
	test(`the readout marks the cell under the pointer (${dir})`, async ({ colorScheme, page }) => {
		await mount(page, colorScheme, { dir });
		await expect(mark(page)).toHaveCount(0);
		for (const [row, column] of [
			[0, 0],
			[0, 23],
			[3, 9],
			[6, 0],
			[6, 23],
		] as const) {
			await cell(page, row, column).hover();
			const { label, values } = week.data[row] ?? { label: "", values: [] };
			await expect(tip(page)).toHaveText(`${label} ${week.columns[column] ?? ""}${String(values[column])}`);
			await expect(tip(page)).toBeInViewport({ ratio: 0.99 });
			const [target, drawn] = [await bounds(cell(page, row, column)), await bounds(mark(page))];
			expect(drawn.left).toBeCloseTo(target.left, 0);
			expect(drawn.right).toBeCloseTo(target.right, 0);
			expect(drawn.top).toBeCloseTo(target.top, 0);
			expect(drawn.bottom).toBeCloseTo(target.bottom, 0);
		}
	});

	for (const inlineSize of ["100%", "18rem"]) {
		test(`arrow keys move the way they point at ${inlineSize} (${dir})`, async ({ colorScheme, page }) => {
			await mount(page, colorScheme, { dir, style: { inlineSize } });
			await page.getByRole("slider").focus();
			const middle = async () => {
				const { bottom, left, right, top } = await bounds(mark(page));
				return { x: (left + right) / 2, y: (top + bottom) / 2 };
			};
			// The slider starts on the largest amount, Wednesday at 13:00, so each key has room.
			for (const [key, x, y] of [
				["ArrowLeft", -1, 0],
				["ArrowUp", 0, -1],
				["ArrowRight", 1, 0],
				["ArrowDown", 0, 1],
			] as const) {
				const before = await middle();
				await page.keyboard.press(key);
				const after = await middle();
				expect([Math.sign(Math.round(after.x - before.x)), Math.sign(Math.round(after.y - before.y))]).toEqual([
					x,
					y,
				]);
			}
		});
	}
}

for (const variant of ["default", "hero"] as const) {
	test(`each step stands out more from a ${variant} panel than the one before`, async ({ colorScheme, page }) => {
		const heatmap = createElement(Heatmap, week);
		await openUI(page, createElement(Panel, { "aria-label": "Hours", variant }, heatmap), colorScheme);
		const region = page.getByRole("region", { name: "Hours" });
		const panel = await region.evaluate((main) => getComputedStyle(main).backgroundColor);
		const steps = await page.locator(".baui-heatmap-scale [data-level]").evaluateAll((swatches) => {
			const context = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
			return swatches.map((swatch) => {
				if (!context) {
					return "";
				}
				context.fillStyle = getComputedStyle(swatch).backgroundColor;
				context.fillRect(0, 0, 1, 1);
				return `rgb(${context.getImageData(0, 0, 1, 1).data.slice(0, 3).join(", ")})`;
			});
		});
		const ratios = steps.map((step) => contrast(step, panel));
		expect(ratios).toHaveLength(6);
		expect(ratios).toEqual([...ratios].sort((a, b) => a - b));
		expect(new Set(steps).size).toBe(6);
		expect(ratios[5]).toBeGreaterThanOrEqual(3);
	});
}

test("a finger has room for every cell, and nothing runs out of a phone at any text size", async ({
	colorScheme,
	page,
}) => {
	for (const size of [100, 200]) {
		const text = createElement("style", null, `html { font-size: ${String(size)}% }`);
		const heatmap = createElement(Heatmap, { ...week, style: { inlineSize: "240px" } });
		await openUI(page, createElement("div", null, text, heatmap), colorScheme);
		const figure = await bounds(page.getByRole("figure"));
		const last = await bounds(cell(page, 6, 23));
		expect(last.right).toBeLessThanOrEqual(figure.right + 0.5);
		expect(last.width * last.height).toBeGreaterThan(400);
		const scale = await bounds(page.locator(".baui-heatmap-levels"));
		expect(scale.left).toBeGreaterThanOrEqual(figure.left - 0.5);
		expect(scale.right).toBeLessThanOrEqual(figure.right + 0.5);
		expect(scale.bottom, "The key above the cells").toBeLessThan((await bounds(cell(page, 0, 0))).top);
	}
});

test("names enough rows and keeps the readout on a phone with large text", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 640 });
	const columns = ["9:00 AM", "10:00 PM"];
	const rows = (names: readonly string[]) => names.map((label) => ({ label, tickLabel: label, values: [2, 7] }));
	for (const [names, shown] of [
		[["Sun", "Wednesday"], "Wednesday"],
		[["Mo", "Tu", "We", "Th", "Fr", "Sa"], "Sa"],
	] as const) {
		await mount(page, colorScheme, { columns, data: rows(names) });
		await page.addStyleTag({ content: "html { font-size: 200% }" });
		await expect(page.locator(".baui-heatmap-rows").getByText(shown, { exact: true })).toBeVisible();
		await page.locator(".baui-chart-scrub > span").last().hover();
		const { left, right } = await bounds(tip(page));
		expect(left).toBeGreaterThanOrEqual(0);
		expect(right).toBeLessThanOrEqual(320);
	}
});

test("the name of the last of many columns stays inside the figure", async ({ colorScheme, page }) => {
	const columns = Array.from({ length: 31 }, (_, day) => `${String(day + 1)} December`);
	const data = [{ label: "Orders", values: columns.map((_, day) => day) }];
	for (const dir of ["ltr", "rtl"]) {
		for (const inlineSize of ["36rem", "18rem"]) {
			await openUI(
				page,
				createElement(Heatmap, { ...week, columns, data, dir, style: { inlineSize } }),
				colorScheme,
			);
			const [figure, name] = [
				inline(await bounds(page.getByRole("figure")), dir),
				inline(await bounds(page.locator(".baui-heatmap-columns").getByText("31 December")), dir),
			];
			expect(name.end, `${dir} at ${inlineSize}`).toBeLessThanOrEqual(figure.end + 0.5);
		}
	}
});

test("without scripts the cells and the table stay, and no dead slider", async ({ colorScheme, noScripts, page }) => {
	await openUI(noScripts, createElement(Heatmap, week), colorScheme);
	await expect(noScripts.getByRole("slider")).toHaveCount(0);
	await mount(page, colorScheme);
	await expect(page.getByRole("slider", { name: "Orders" })).toHaveCount(1);
	for (const target of [noScripts, page]) {
		await expect(cell(target, 5, 19)).toBeVisible();
		const chart = target.getByRole("figure", { name: week.summary });
		await chart.locator("summary").click();
		await expect(chart.getByRole("rowheader")).toHaveCount(24);
		await expect(chart.getByRole("columnheader", { name: "Saturday" })).toBeAttached();
	}
});
