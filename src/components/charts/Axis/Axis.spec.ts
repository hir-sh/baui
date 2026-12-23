import { bounds, inline } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { unscaled } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

const data = [
	{ label: "Mon", value: 1_250_000 },
	{ label: "Tue", value: -1_250_000 },
];

for (const dir of ["ltr", "rtl"] as const) {
	test(`long scale labels stay beside the plot, and only zero has a solid line (${dir})`, async ({
		colorScheme,
		page,
	}) => {
		await openUI(page, createElement(Chart, { ...unscaled, data, dir, variant: "bar" }), colorScheme);
		const plot = inline(await bounds(page.locator(".baui-chart-plot")), dir);
		const label = inline(await bounds(page.locator(".baui-chart-scale span").first()), dir);
		expect(plot.start - label.end, "Close to the longest label, clear of it").toBeCloseTo(10, 0);
		await expect(page.locator(".baui-chart-zero")).toHaveCSS("border-bottom-style", "solid");
		const styles = await page
			.locator(".baui-chart-axis div")
			.evaluateAll((lines) => lines.map((line) => getComputedStyle(line).borderBottomStyle));
		expect(new Set(styles)).toEqual(new Set(["dashed"]));
		const middles = async (part: string, edge: number) =>
			page.locator(part).evaluateAll(
				(parts, share) =>
					parts.map((element) => {
						const { height, top } = element.getBoundingClientRect();
						return top + height * share;
					}),
				edge,
			);
		const [texts, lines] = [await middles(".baui-chart-scale span", 0.5), await middles(".baui-chart-axis div", 1)];
		expect(texts).toHaveLength(lines.length);
		for (const [index, text] of texts.entries()) {
			expect(Math.abs(text - (lines[index] ?? 0)), "Each label stands at its line").toBeLessThan(3);
		}
	});
}
