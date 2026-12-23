import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";

test("the comparison stays dashed and the readout is anchored to the curve", async ({ colorScheme, page }) => {
	// The readout needs React in the page. Static markup from openUI never shows it.
	await mountUI(
		page,
		`import Chart from "./src/components/charts/Chart";
		import { series } from "./tests/chartData";
		render(h(Chart, series));`,
		colorScheme,
	);
	const main = page.locator(".baui-chart-line");
	const comparison = page.locator(".baui-chart-comparison");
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
