import { bounds } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Locator } from "@playwright/test";

test("the list never covers the points it reads out", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		render(h(Chart, series));`,
		colorScheme,
	);
	for (const [index, zone] of (await page.locator(".baui-chart-scrub > span").all()).entries()) {
		await zone.hover();
		const list = await bounds(page.locator(".baui-chart-readout .baui-tooltip > span"));
		const dots = page.locator(".baui-chart-dot");
		await expect(dots).toHaveCount(2);
		for (const dot of await dots.all()) {
			const box = await bounds(dot);
			const apart = box.right <= list.left || box.left >= list.right || box.top >= list.bottom;
			expect(apart, `The list covers a point of sample ${String(index)}`).toBe(true);
		}
	}
});

test("the readout of a phone overview leaves out the comparison like the plot", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		render(h(Chart, { ...series, overview: true }));`,
		colorScheme,
	);
	const wide = (page.viewportSize()?.width ?? 0) >= 624;
	await page.locator(".baui-chart-scrub > span").nth(2).hover();
	const overlay = page.locator(".baui-chart-readout");
	await expect(overlay.getByText("160 W")).toBeVisible();
	await expect(overlay.getByText("Previous week")).toBeVisible({ visible: wide });
	await expect(overlay.getByText("140 W")).toBeVisible({ visible: wide });
	await expect(overlay.locator(".baui-chart-dot.baui-chart-comparison")).toBeVisible({ visible: wide });
});

test("a single series keeps its label at the point", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { labels } from "./tests/chartData";
		const data = [40, 100, null, 80].map((value, index) => ({ label: "Day " + (index + 1), value }));
		render(h(Chart, { ...labels, data, missingLabel: "No data" }));`,
		colorScheme,
	);
	const zones = page.locator(".baui-chart-scrub > span");
	const tip = page.locator(".baui-chart-guide > .baui-tooltip");
	await zones.nth(1).hover();
	await expect(tip).toHaveText("Day 2100");
	const [label, dot] = [await bounds(tip.locator("> span")), await bounds(page.locator(".baui-chart-dot"))];
	expect(label.bottom).toBeLessThanOrEqual(dot.top);
	await zones.nth(2).hover();
	await expect(tip).toHaveText("Day 3No data");
	await expect(page.locator(".baui-chart-dot")).toHaveCount(0);
	const plot = await bounds(page.locator(".baui-chart-plot"));
	const guide = await bounds(page.locator(".baui-chart-guide"));
	expect((plot.bottom - guide.top) / plot.height, "Halfway between its neighbors, 100 and 80").toBeCloseTo(0.45, 2);
});

test("every name of several series keeps its sample and value in one row", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { channels } from "./tests/chartData";
		render(h(Chart, channels));`,
		colorScheme,
	);
	await page.locator(".baui-chart-scrub > span").nth(1).hover();
	const rows = page.locator(".baui-chart-rows > span");
	await expect(rows).toHaveText(["Tue", "Online store", "50", "Shops", "25", "Marketplace", "–"]);
	for (const index of [1, 3, 5]) {
		const [name, value] = [await bounds(rows.nth(index)), await bounds(rows.nth(index + 1))];
		const sample = await bounds(rows.nth(index).locator("svg"));
		expect(name.top).toBeCloseTo(value.top, 0);
		expect(sample.top).toBeGreaterThanOrEqual(name.top - 0.5);
		expect(sample.bottom).toBeLessThanOrEqual(name.bottom + 0.5);
	}
	await expect(page.locator(".baui-chart-dot")).toHaveCount(2);
});

test("the label of a bar stands clear of its slot, whichever side has room", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { labels, series } from "./tests/chartData";
		const data = series.data.map(({ label, value }) => ({ label, value }));
		render(h(Chart, { ...labels, data, variant: "bar" }));`,
		colorScheme,
	);
	for (const zone of await page.locator(".baui-chart-scrub > span").all()) {
		await zone.hover();
		const label = await bounds(page.locator(".baui-chart-list .baui-chart-pair"));
		const slot = await bounds(page.locator(".baui-chart-band"));
		expect(label.right <= slot.left || label.left >= slot.right || label.bottom <= slot.top).toBe(true);
		const [day, value] = [
			await bounds(page.locator(".baui-chart-pair > span").first()),
			await bounds(page.locator(".baui-chart-pair > span").last()),
		];
		expect(value.left - day.right).toBeGreaterThan(4);
	}
});

// Fills in red, green and blue. The samples have oklch colors, which a canvas converts.
const fills = (locator: Locator) =>
	locator.evaluateAll((elements) =>
		elements.map((element) => {
			const context = document.createElement("canvas").getContext("2d");
			if (!context) {
				throw new Error("The browser has no canvas");
			}
			context.fillStyle = getComputedStyle(element).backgroundColor;
			context.fillRect(0, 0, 1, 1);
			return `rgb(${[...context.getImageData(0, 0, 1, 1).data].slice(0, 3).join(", ")})`;
		}),
	);

test("the samples and the text of the readout stand out from its label", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { seriesTones } from "./src/shared/series";
		import { channels, series } from "./tests/chartData";
		const tones = seriesTones.map((tone) => ({ key: tone, label: tone, tone }));
		const values = Object.fromEntries(seriesTones.map((tone) => [tone, 10]));
		render(h("div", null,
			h(Chart, { ...channels, series: tones, data: [{ label: "Mon", values }], variant: "bar" }),
			h(Chart, { ...series, variant: "bar" })));`,
		colorScheme,
	);
	for (const [index, count] of [12, 2].entries()) {
		await page.locator(".baui-chart").nth(index).locator(".baui-chart-scrub > span").first().hover();
		const samples = page.locator(".baui-chart-rows .baui-chart-swatch");
		await expect(samples).toHaveCount(count);
		const [label = ""] = await fills(page.locator(".baui-chart-readout .baui-tooltip > span"));
		for (const color of await fills(samples)) {
			expect(contrast(color, label), `${color} on ${label}`).toBeGreaterThanOrEqual(3);
		}
		const inks = await page
			.locator(".baui-chart-rows > span")
			.evaluateAll((texts) => texts.slice(1).map((text) => getComputedStyle(text).color));
		expect(new Set(inks).size, "Every name and value has one color").toBe(1);
	}
});
