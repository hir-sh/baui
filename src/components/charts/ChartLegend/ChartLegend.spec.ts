import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { channels } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

import ChartLegend from "./ChartLegend";

test("the samples of the legend look like the bars they name", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, { ...channels, legend: true, variant: "bar" }), colorScheme);
	const looks = (selector: string) =>
		page.locator(`${selector} .baui-chart-fill`).evaluateAll((samples) =>
			samples.map((sample) => {
				const { backgroundColor, backgroundImage } = getComputedStyle(sample);
				return `${backgroundColor} ${backgroundImage}`;
			}),
		);
	const names = await looks("figcaption");
	expect(names).toHaveLength(3);
	expect(await looks(".baui-chart-bars > div:first-child")).toEqual(names);
});

test("long names wrap beside their sample in a narrow panel", async ({ colorScheme, page }) => {
	const names = ["Online store and mobile app", "Marketplace", "Shops in train stations"];
	await openUI(
		page,
		createElement(ChartLegend, {
			series: names.map((label) => ({ key: label, label })),
			style: { inlineSize: "9rem" },
		}),
		colorScheme,
	);
	const list = await bounds(page.getByRole("list"));
	for (const item of await page.getByRole("listitem").all()) {
		const [box, sample] = await Promise.all([bounds(item), bounds(item.locator("svg"))]);
		expect(box.right).toBeLessThanOrEqual(list.right + 0.5);
		expect(sample.width).toBeCloseTo(20, 0);
	}
});
