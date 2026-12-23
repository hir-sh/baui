import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Metric from "@/components/data/Metric";

import Sparkline from "./Sparkline";

const values = [20, 28, 24, 37, 32, 41, 29];

for (const dir of ["ltr", "rtl"]) {
	test(`the line stays inside its box and ends at the latest value in ${dir}`, async ({ colorScheme, page }) => {
		await openUI(page, createElement(Sparkline, { label: "Up from 20 to 29", values }), colorScheme, dir);
		const image = page.getByRole("img", { name: "Up from 20 to 29" });
		const box = await bounds(image);
		const [line, dot] = await Promise.all(
			[".baui-sparkline > path:first-child", ".baui-sparkline > [data-dots]"].map(async (path) =>
				bounds(page.locator(path)),
			),
		);
		expect(line?.top).toBeGreaterThanOrEqual(box.top);
		expect(line?.bottom).toBeLessThanOrEqual(box.bottom);
		const middle = ((dot?.left ?? 0) + (dot?.right ?? 0)) / 2;
		expect(dir === "rtl" ? middle - box.left : box.right - middle, "Next to the end edge").toBeLessThan(6);
	});
}

test("a tile stretches its line from edge to edge of the text", async ({ colorScheme, page }) => {
	const chart = createElement(Sparkline, { label: "Up from 20 to 29", values });
	const metric = createElement(Metric, { chart, label: "Orders", style: { maxInlineSize: "20rem" }, value: "345" });
	await openUI(page, metric, colorScheme);
	const image = page.getByRole("img");
	const [line, name] = await Promise.all([bounds(image), bounds(page.getByRole("term"))]);
	expect(line.left).toBeCloseTo(name.left, 0);
	expect(line.width).toBeGreaterThan(200);
	const ink = await image.evaluate((node) => getComputedStyle(node).color);
	await expect(image).toHaveCSS("stroke", ink);
});
