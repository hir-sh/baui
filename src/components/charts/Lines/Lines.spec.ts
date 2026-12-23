import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { unscaled } from "@tests/chartData";
import { createElement } from "react";

import Chart from "@/components/charts/Chart";
import { seriesTones } from "@/shared/series";

test("the comparison stays dashed and the readout is anchored to the curve", async ({ colorScheme, page }) => {
	// The readout needs React in the page. Static markup from openUI never shows it.
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		render(h(Chart, series));`,
		colorScheme,
	);
	const main = page.locator(".baui-chart-lines .baui-chart-line");
	const comparison = page.locator(".baui-chart-lines .baui-chart-comparison");
	await expect(main).toHaveCSS("vector-effect", "non-scaling-stroke");
	await expect(main).toHaveCSS("stroke-width", "3px");
	await expect(comparison).toHaveCSS("stroke-dasharray", /5(?:px)?[ ,]+6(?:px)?/u);
	await expect(comparison).toHaveCSS("stroke-width", "2.3px");
	await page.locator(".baui-chart-scrub > span").nth(2).hover();
	const readout = page.locator(".baui-chart-readout");
	await expect(readout.locator(".baui-tooltip")).toContainText("160 W");
	// Firefox includes stroke bounds in the client rect. Measure the path centerline.
	const peak = await main.evaluate((element: SVGPathElement) => {
		const transform = element.getScreenCTM();
		if (!transform) {
			throw new Error("Chart has no screen coordinates");
		}
		return new DOMPoint(0, element.getBBox().y).matrixTransform(transform).y;
	});
	const dot = await readout
		.locator(".baui-chart-dot")
		.first()
		.evaluate((element) => {
			const { height, top } = element.getBoundingClientRect();
			return top + height / 2;
		});
	expect(Math.abs(peak - dot)).toBeLessThan(2);
});

test("a reading without a line shows as a round dot in every tone", async ({ colorScheme, page }) => {
	const series = seriesTones.map((tone) => ({ key: tone, label: tone, tone }));
	const values = Object.fromEntries(seriesTones.map((tone, index) => [tone, index + 1]));
	const chart = createElement(Chart, { ...unscaled, data: [{ label: "Mon", values }], series });
	await openUI(page, chart, colorScheme);
	const dots = page.locator('.baui-chart-lines [data-dots="true"]');
	await expect(dots).toHaveCount(seriesTones.length);
	const looks = await dots.evaluateAll((paths) =>
		paths.map((path) => {
			const { strokeDasharray, strokeLinecap, strokeWidth } = getComputedStyle(path);
			return [strokeDasharray, strokeLinecap, strokeWidth].join(" ");
		}),
	);
	expect(new Set(looks)).toEqual(new Set(["none round 8px"]));
});
