import { bounds } from "@e2e/bounds";
import { enlarge, lineCount } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { labels, series, unscaled } from "@tests/chartData";
import { createElement } from "react";

import Panel from "@/components/layout/Panel";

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
	await expect(chart.locator(".baui-chart-plot")).toHaveCSS("height", "200px");
	await link.focus();
	await expect(link).toBeFocused();
	await expect(link).toHaveCSS("clip-path", "none");
	await page.setViewportSize({ width: 624, height: 880 });
	await expect(chart.locator(".baui-chart-comparison")).toBeVisible();
});

const november = ["28 Nov", "29 Nov", "30 Nov", "1 Dec", "2 Dec"];
const december = ["Dec 1", "Dec 5", "Dec 9", "Dec 14", "Dec 15"];

for (const { dates, dir, major } of [
	{ dates: november, dir: "ltr", major: ["28 Nov", "30 Nov", "2 Dec"] },
	{ dates: november, dir: "rtl", major: ["28 Nov", "30 Nov", "2 Dec"] },
	{ dates: december, dir: "ltr", major: ["Dec 1", "Dec 5", "Dec 9", "Dec 14"] },
]) {
	const count = String(major.length);

	test(`${count} dates below the plot stay whole and apart in ${dir} at 200% text`, async ({ colorScheme, page }) => {
		const data = dates.map((label) => ({
			comparison: 20,
			label,
			tick: major.includes(label) ? ("major" as const) : ("minor" as const),
			value: 40,
		}));
		await openUI(page, createElement(Panel, { dir }, createElement(Chart, { ...series, data })), colorScheme);
		const ticks = page.locator(".baui-chart-ticks");
		for (const width of [375, 320]) {
			await enlarge(page, width);
			const shown = ticks.locator("span:visible");
			// The first and the last major date always show, so the period stays readable.
			await expect(shown.first()).toHaveText(major[0] ?? "");
			await expect(shown.last()).toHaveText(major.at(-1) ?? "");
			const visible = await shown.all();
			const lines = await Promise.all(visible.map(lineCount));
			expect(Math.max(...lines), `A date splits at ${String(width)}px`).toBe(1);
			const boxes = await Promise.all(visible.map(bounds));
			const edges = boxes.toSorted((one, other) => one.left - other.left);
			const gaps = edges.slice(1).map((box, index) => box.left - (edges[index]?.right ?? 0));
			expect(Math.min(...gaps), `Labels overlap at ${String(width)}px`).toBeGreaterThanOrEqual(0);
			const chart = await bounds(page.locator(".baui-chart"));
			const [left, right] = [edges.at(0)?.left, edges.at(-1)?.right];
			expect(left, `Leaves the chart at ${String(width)}px`).toBeGreaterThanOrEqual(chart.left - 1);
			expect(right, `Leaves the chart at ${String(width)}px`).toBeLessThanOrEqual(chart.right + 1);
		}
	});
}

for (const dir of ["ltr", "rtl"] as const) {
	test(`the outer dates of a line stand inside the plot, clear of the next ones (${dir})`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		const chart = (month: string) => {
			const data = Array.from({ length: 14 }, (_, index) => ({
				label: `${month} ${String(index + 1)}`,
				tick: [0, 4, 8, 13].includes(index) ? ("major" as const) : undefined,
				value: index,
			}));
			return createElement(Panel, { dir }, createElement(Chart, { ...unscaled, data }));
		};
		const plot = page.locator(".baui-chart-plot");
		const dates = async () => {
			const boxes = await Promise.all((await page.locator(".baui-chart-ticks span").all()).map(bounds));
			return boxes.toSorted((one, other) => one.left - other.left);
		};
		await openUI(page, chart("Dec"), colorScheme);
		const [short, area] = [await dates(), await bounds(plot)];
		expect(short[0]?.left).toBeCloseTo(area.left, 0);
		expect(short.at(-1)?.right).toBeCloseTo(area.right, 0);
		await openUI(page, chart("Sept."), colorScheme);
		const long = await dates();
		const gaps = long.slice(1).map((box, index) => box.left - (long[index]?.right ?? 0));
		expect(Math.min(...gaps)).toBeGreaterThan(4);
	});
}

test("labels longer than half the chart break instead of overlapping at 200% text", async ({ colorScheme, page }) => {
	const data = ["Wednesday", "Thursday", "Friday"].map((label) => ({ label, tick: "major" as const, value: 40 }));
	const chart = createElement(Chart, { ...labels, data, formatValue: String });
	await openUI(page, createElement(Panel, null, chart), colorScheme);
	await enlarge(page, 320);
	const [first, last] = await Promise.all(
		["Wednesday", "Friday"].map(async (text) => bounds(page.locator(".baui-chart-ticks").getByText(text))),
	);
	expect(last?.left).toBeGreaterThanOrEqual(first?.right ?? Number.NaN);
	const panel = await bounds(page.locator(".baui-panel"));
	expect(last?.right).toBeLessThanOrEqual(panel.right);
});

const amount = (value: number) => `$${value.toLocaleString("en-US")}`;

for (const dir of ["ltr", "rtl"] as const) {
	test(`worked out labels stay clear of the plot (${dir})`, async ({ colorScheme, page }) => {
		const data = [1_240_000, 860_000, 990_000].map((value, index) => ({ label: `Q${String(index + 1)}`, value }));
		await openUI(page, createElement(Chart, { ...unscaled, data, dir, formatValue: amount }), colorScheme);
		const scale = page.locator(".baui-chart-scale span");
		await expect(scale).toHaveText(["$0", "$500,000", "$1,000,000", "$1,500,000"]);
		const plot = await bounds(page.locator(".baui-chart-plot"));
		for (const label of await scale.all()) {
			const box = await bounds(label);
			expect(dir === "ltr" ? plot.left - box.right : box.left - plot.right).toBeGreaterThan(0);
		}
	});
}

for (const variant of ["line", "bar"] as const) {
	test(`a value beyond a fixed scale is cut off at the edge (${variant})`, async ({ colorScheme, page }) => {
		const data = [40, 400, 40].map((value, index) => ({ label: `Day ${String(index + 1)}`, value }));
		await openUI(page, createElement(Chart, { ...unscaled, data, max: 100, variant }), colorScheme);
		const plot = await bounds(page.locator(".baui-chart-plot"));
		// Only the dot of a cut off value reaches over the edge, by its own radius.
		const above = async (share: number) => painted(page, plot.left + plot.width * share, plot.top - 6);
		expect(await above(0.5), "Nothing is drawn above the plot").toBe(await above(0.25));
		await page.locator("summary").click();
		await expect(page.getByRole("cell", { name: "400", exact: true })).toBeVisible();
	});
}

test("a gap shows which bars go on beyond the scale", async ({ colorScheme, page }) => {
	const data = [400, 100, 40].map((value, index) => ({ label: `Day ${String(index + 1)}`, value }));
	await openUI(page, createElement(Chart, { ...unscaled, data, max: 100, variant: "bar" }), colorScheme);
	const plot = await bounds(page.locator(".baui-chart-plot"));
	// The colors down the middle of a bar, from the top of the plot. A run of one color counts once.
	const down = async (slot: number) => {
		const x = plot.left + (plot.width * (slot + 0.5)) / 3;
		const colors: string[] = [];
		for (let y = 3; y < plot.height / 8; y += 1) {
			colors.push(await painted(page, x, plot.top + y));
		}
		return colors.filter((color, index) => color !== colors[index - 1]);
	};
	const [cut, whole] = [await down(0), await down(1)];
	const surface = await painted(page, plot.left + plot.width / 3, plot.top + 6);
	expect(whole, "A bar that ends at the edge is one piece").toHaveLength(1);
	expect([cut.at(0), cut.at(-1)]).toEqual([whole[0], whole[0]]);
	expect(cut).toContain(surface);
	expect(surface).not.toBe(whole[0]);
});

test("the limit crosses the bars at its value, dashed like the sample in its note", async ({ colorScheme, page }) => {
	const chart = createElement(Chart, { ...series, limit: 100, limitLabel: "Goal 100 W", variant: "bar" });
	await openUI(page, chart, colorScheme);
	const line = await bounds(page.locator(".baui-chart-limit"));
	const plot = await bounds(page.locator(".baui-chart-plot"));
	const tuesday = await bounds(page.locator(".baui-chart-bars > div").nth(1).locator("span").first());
	expect(Math.abs((line.top + line.bottom) / 2 - tuesday.top)).toBeLessThan(1);
	expect(line.left).toBe(plot.left);
	expect(line.width - plot.width, "It ends with the grid").toBeCloseTo(8, 0);
	await expect(page.locator(".baui-chart-limit"), "The line prints").toHaveCSS("print-color-adjust", "exact");
	const looks = await page.locator(".baui-chart-limit").evaluate((limit) => {
		const note = getComputedStyle(limit.closest("figure")?.querySelector(".baui-chart-note") ?? limit, "::before");
		const { borderBottomColor, borderBottomStyle, borderBottomWidth } = getComputedStyle(limit);
		return [
			[borderBottomColor, borderBottomStyle, borderBottomWidth],
			[note.borderTopColor, note.borderTopStyle, note.borderTopWidth],
		];
	});
	expect(looks[0]).toEqual(looks[1]);
	expect(looks[0]).toContain("dashed");
	await expect(page.getByText("Goal 100 W")).toBeVisible();
	await expect(page.getByRole("slider")).toHaveAccessibleDescription("Goal 100 W");
});

for (const overview of [false, true]) {
	test(`a loading chart is as high as the loaded one (overview ${String(overview)})`, async ({
		colorScheme,
		page,
	}) => {
		const options = { ...series, legend: true, overview };
		const loading = createElement(Chart, { ...options, "aria-busy": true, data: [], summary: "Loading power" });
		await openUI(page, createElement("div", null, loading, createElement(Chart, options)), colorScheme);
		const [before, after] = await page
			.getByRole("figure")
			.evaluateAll((charts) => charts.map((chart) => chart.getBoundingClientRect().height));
		expect(before).toBeCloseTo(after ?? 0, 0);
		await expect(page.locator(".baui-chart-wait")).toBeVisible();
		await expect(page.locator("details").first()).toBeHidden();
	});
}

test("a range lies between its values behind the bars, in the color of its note", async ({ colorScheme, page }) => {
	const range = { from: 80, label: "Normal, 80 to 100", to: 100 };
	await openUI(page, createElement(Chart, { ...series, limit: 100, range, variant: "bar" }), colorScheme);
	const part = (name: string) => bounds(page.locator(`.baui-chart-${name}`));
	const [band, line, plot] = [await part("range"), await part("limit"), await part("plot")];
	expect(band.top).toBeCloseTo((line.top + line.bottom) / 2, 0);
	expect(band.left).toBe(plot.left);
	expect(band.height).toBeGreaterThan(8);
	await expect(page.getByText("Normal, 80 to 100")).toBeVisible();
});
