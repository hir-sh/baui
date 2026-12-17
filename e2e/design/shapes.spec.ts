import { dropCornerShape, inspectCorners } from "../../tools/visual/shapes.ts";
import { expect, openFixture, test } from "../fixture.ts";

const broken = (mode: string) =>
	[
		"div.baui-row has a 14px top-left radius. Expected inset 8px + inner 10px = 18px around div.baui-row-icon in div.baui-row.",
		"div.baui-row has a 14px bottom-left radius. Expected inset 8px + inner 10px = 18px around div.baui-row-icon in div.baui-row.",
		"div.baui-cut has a square bottom-right corner on a free edge. Round all four.",
		"input.baui-pill-field is a text field. Use --baui-radius, 14px before smoothing.",
	].map((issue) => `Corner${mode}: ${issue}`);

test("Corner checks pass Forma shapes and name broken ones", async ({ page }) => {
	await openFixture(page, new URL("./shapes.html", import.meta.url), [
		new URL("./shapes.css", import.meta.url),
		new URL("../../src/tokens/theme.css", import.meta.url),
		new URL("../../src/tokens/shape.css", import.meta.url),
	]);
	const native = await page.evaluate(() => CSS.supports("corner-shape", "superellipse(1.4)"));
	expect(await inspectCorners(page.locator("#good"))).toEqual([]);
	expect(await inspectCorners(page.locator("#bad"))).toEqual(broken(native ? "" : " without corner-shape"));
	await page.evaluate(dropCornerShape);
	expect(await inspectCorners(page.locator("#good"), true)).toEqual([]);
	expect(await inspectCorners(page.locator("#bad"), true)).toEqual(broken(" without corner-shape"));
});
