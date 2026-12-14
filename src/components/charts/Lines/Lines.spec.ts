import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { series } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";

test("the comparison stays dashed and the peak is anchored to the curve", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Chart, series), colorScheme);
	const main = page.locator(".baui-chart-line");
	const comparison = page.locator(".baui-chart-comparison");
	await expect(main).toHaveCSS("vector-effect", "non-scaling-stroke");
	await expect(main).toHaveCSS("stroke-width", "3px");
	await expect(comparison).toHaveCSS("stroke-dasharray", /5(?:px)?[ ,]+6(?:px)?/u);
	await expect(comparison).toHaveCSS("stroke-width", "2.3px");
	await expect(page.locator(".baui-chart-peak b")).toHaveText("160 W");
	// Firefox includes stroke bounds in the client rect. Measure the path centerline.
	const peak = await main.evaluate((element: SVGPathElement) => {
		const transform = element.getScreenCTM();
		if (!transform) {
			throw new Error("Chart has no screen coordinates");
		}
		return new DOMPoint(0, element.getBBox().y).matrixTransform(transform).y;
	});
	const guide = await page.locator(".baui-chart-peak").evaluate((element) => element.getBoundingClientRect().top);
	expect(Math.abs(peak - guide)).toBeLessThan(2);
});
