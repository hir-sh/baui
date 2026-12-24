import { bounds } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import type { Locator } from "@playwright/test";
import { series } from "@tests/chartData";

for (const data of ["series", "channels"]) {
	test(`the readout never covers the points it reads out (${data})`, async ({ colorScheme, page }) => {
		await mountUI(
			page,
			`import Chart from "./src/components/charts/Chart";
			import { ${data} } from "./tests/chartData";
			render(h(Chart, ${data}));`,
			colorScheme,
		);
		for (const [index, zone] of (await page.locator(".baui-chart-scrub > span").all()).entries()) {
			await zone.hover();
			const tooltip = page.locator(".baui-chart-readout .baui-tooltip > span");
			await expect(tooltip).toContainText(series.data[index]?.label ?? "");
			const label = await bounds(tooltip);
			const dots = page.locator(".baui-chart-dot");
			await expect(dots.nth(1)).toBeVisible();
			for (const dot of await dots.all()) {
				const box = await bounds(dot);
				const apart = box.right <= label.left || box.left >= label.right || box.top >= label.bottom;
				expect(apart, `It covers a point of sample ${String(index)}`).toBe(true);
			}
		}
	});
}

for (const { shown, width } of [
	{ shown: false, width: 390 },
	{ shown: false, width: 623 },
	{ shown: true, width: 624 },
]) {
	test(`the readout of an overview leaves out the comparison like the plot (${String(width)}px)`, async ({
		colorScheme,
		page,
	}) => {
		await page.setViewportSize({ width, height: 880 });
		await mountUI(
			page,
			`import Chart from "./src/components/charts/Chart";
			import { series } from "./tests/chartData";
			render(h(Chart, { ...series, overview: true }));`,
			colorScheme,
		);
		await page.locator(".baui-chart-scrub > span").nth(2).hover();
		const overlay = page.locator(".baui-chart-readout");
		await expect(overlay.getByText("160 W")).toBeVisible();
		await expect(overlay.getByText("140 W")).toBeVisible({ visible: shown });
		await expect(overlay.locator(".baui-chart-dot.baui-chart-comparison")).toBeVisible({ visible: shown });
	});
}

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
	const tip = page.locator(".baui-chart-tip > .baui-tooltip");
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

test("a large label breaks between its amounts, never within one", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		document.documentElement.style.fontSize = "200%";
		const data = series.data.map((row) => ({ ...row, value: 4550, comparison: 3000 }));
		const formatValue = (value) => "$" + value.toLocaleString("en-US");
		render(h(Chart, { ...series, data, formatValue, max: 5000 }));`,
		colorScheme,
	);
	await page.locator(".baui-chart-scrub > span").nth(2).hover();
	const amounts = page.locator(".baui-chart-pair > span:not(:first-child)");
	await expect(amounts).toHaveText(["$4,550", "$3,000"]);
	const lines = await amounts.evaluateAll((texts) =>
		texts.map((text) => {
			const { lineHeight } = getComputedStyle(text);
			return Math.round(text.getBoundingClientRect().height / parseFloat(lineHeight));
		}),
	);
	expect(lines).toEqual([1, 1]);
	const label = await bounds(page.locator(".baui-chart-pair"));
	const last = await bounds(amounts.last());
	expect(last.right).toBeLessThanOrEqual(label.right);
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

test("the label of a bar stands over it within the plot, and only that bar gets stronger", async ({
	colorScheme,
	page,
}) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { labels, series } from "./tests/chartData";
		const data = series.data.map(({ label, value }) => ({ label, value }));
		render(h(Chart, { ...labels, data, variant: "bar" }));`,
		colorScheme,
	);
	const plot = await bounds(page.locator(".baui-chart-plot"));
	for (const [index, zone] of (await page.locator(".baui-chart-scrub > span").all()).entries()) {
		await zone.hover();
		await expect(page.locator(".baui-chart-tip")).toContainText(series.data[index]?.label ?? "");
		const label = await bounds(page.locator(".baui-chart-tip .baui-chart-pair"));
		const bar = await bounds(page.locator(".baui-chart-band .baui-chart-fill"));
		expect(label.bottom).toBeLessThanOrEqual(bar.top);
		expect(label.left).toBeGreaterThanOrEqual(plot.left - 1);
		expect(label.right).toBeLessThanOrEqual(plot.right + 1);
		const middle = (label.left + label.right) / 2;
		const centered = Math.abs(middle - (bar.left + bar.right) / 2) < 2;
		expect(centered || label.left < plot.left + 2 || label.right > plot.right - 2).toBe(true);
		const [day, value] = [
			await bounds(page.locator(".baui-chart-pair > span").first()),
			await bounds(page.locator(".baui-chart-pair > span").last()),
		];
		expect(value.left - day.right).toBeGreaterThan(4);
	}
	await page.emulateMedia({ forcedColors: "none" });
	const [strong = ""] = await fills(page.locator(".baui-chart-band .baui-chart-fill"));
	const others = await fills(page.locator(".baui-chart-bars").first().locator(".baui-chart-fill"));
	expect(new Set(others).size).toBe(1);
	expect(others).not.toContain(strong);
});

test("the samples and the text of the readout stand out from its label", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { tones as named } from "./src/shared/tones";
		import { channels, series } from "./tests/chartData";
		const tones = [...named, "gray"].map((tone) => ({ key: tone, label: tone, tone }));
		const values = Object.fromEntries(tones.map(({ key }) => [key, 10]));
		render(h("div", null,
			h(Chart, { ...channels, series: tones, data: [{ label: "Mon", values }], variant: "bar" }),
			h(Chart, { ...series, variant: "bar" })));`,
		colorScheme,
	);
	for (const [index, count] of [13, 1].entries()) {
		await page.locator(".baui-chart").nth(index).locator(".baui-chart-scrub > span").first().hover();
		const samples = page.locator(".baui-chart-readout .baui-chart-swatch");
		await expect(samples).toHaveCount(count);
		const [label = ""] = await fills(page.locator(".baui-chart-readout .baui-tooltip > span"));
		for (const color of await fills(samples)) {
			expect(contrast(color, label), `${color} on ${label}`).toBeGreaterThanOrEqual(3);
		}
		const inks = await page
			.locator(".baui-chart-readout .baui-tooltip > span > span")
			.evaluateAll((texts) => texts.slice(1).map((text) => getComputedStyle(text).color));
		expect(new Set(inks).size, "Every name and value has one color").toBe(1);
	}
});

test("with forced colors the dots of the readout have the colors of their lines", async ({
	colorScheme,
	forcedColors,
	page,
}) => {
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { channels, series } from "./tests/chartData";
		render(h("div", null, h(Chart, series), h(Chart, channels)));`,
		colorScheme,
	);
	await page.emulateMedia({ colorScheme, forcedColors: "active", reducedMotion: "reduce" });
	for (const [index, count] of [2, 3].entries()) {
		const chart = page.locator(".baui-chart").nth(index);
		await chart.locator(".baui-chart-scrub > span").first().hover();
		await expect(chart.locator(".baui-chart-dot")).toHaveCount(count);
		const dots = await fills(chart.locator(".baui-chart-dot"));
		const lines = await chart
			.locator(".baui-chart-lines .baui-chart-line, .baui-chart-lines .baui-chart-comparison")
			.evaluateAll((paths) => paths.map((path) => getComputedStyle(path).stroke));
		expect(new Set(dots)).toEqual(new Set(lines));
	}
	// Axe reads the color that the text had before the system replaced it.
	await page.emulateMedia({ forcedColors });
});
