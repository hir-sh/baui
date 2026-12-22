import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

test("the first RTL tick centers on its pair of bars at the right", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, { ...series, dir: "rtl", variant: "bar" }), colorScheme);
	const positions = await page.locator("svg g").evaluateAll((groups) =>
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
	await expect(page.locator(".baui-chart-scrub")).toHaveCount(0);
});
