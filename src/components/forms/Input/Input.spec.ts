import { bounds } from "@e2e/bounds";
import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Icon from "@/components/foundations/Icon";

import Input from "./Input";

test("adjusts a native range by its configured step without exceeding the maximum", async ({ colorScheme, page }) => {
	const range = h(Input, { "aria-label": "Volume", type: "range", defaultValue: 80, step: 10, max: 100 });
	await openUI(page, range, colorScheme);
	const volume = page.getByRole("slider", { name: "Volume" });
	await volume.press("ArrowRight");
	await checkFocus(volume);
	await expect(volume).toHaveValue("90");
	await volume.press("End");
	await volume.press("ArrowRight");
	await expect(volume).toHaveValue("100");
});

const glass = h(Icon, null, h("circle", { cx: 11, cy: 11, r: 6 }), h("path", { d: "m20 20-4.5-4.5" }));

type Box = Awaited<ReturnType<typeof bounds>>;

// The input's content box, where its text runs.
const textArea = (search: Locator) =>
	search.evaluate((element) => {
		const { borderLeftWidth, borderRightWidth, paddingLeft, paddingRight } = getComputedStyle(element);
		const { left, right } = element.getBoundingClientRect();
		const inset = (...values: string[]) => values.reduce((sum, value) => sum + Number.parseFloat(value), 0);
		return {
			left: left + inset(borderLeftWidth, paddingLeft),
			right: right - inset(borderRightWidth, paddingRight),
		};
	});

// The gaps between the text and the start icon and end slot, on the side each belongs to.
const clearance = (dir: "ltr" | "rtl", text: Pick<Box, "left" | "right">, start: Box, end: Box) =>
	dir === "rtl"
		? { start: start.left - text.right, end: text.left - end.right }
		: { start: text.left - start.right, end: end.left - text.right };

test("a search field keeps its slots clear of the text at the plain field height and passes clicks on the icon to the field", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	for (const [browserPage, dir] of [
		[page, "ltr"],
		[noScripts, "rtl"],
	] as const) {
		const fields = h(
			"div",
			{ dir },
			h(Input, { "aria-label": "Search orders", end: h("kbd", null, "⌘K"), start: glass, type: "search" }),
			h(Input, { "aria-label": "Order number" }),
		);
		await openUI(browserPage, fields, colorScheme);
		const search = browserPage.getByRole("searchbox", { name: "Search orders" });
		const start = await bounds(browserPage.locator(".baui-input-start svg"));
		await browserPage.mouse.click((start.left + start.right) / 2, (start.top + start.bottom) / 2);
		await expect(search).toBeFocused();
		await checkFocus(search);
		const end = await bounds(browserPage.locator(".baui-input-end kbd"));
		const gaps = clearance(dir, await textArea(search), start, end);
		expect(gaps.start).toBeGreaterThanOrEqual(8);
		expect(gaps.end).toBeGreaterThanOrEqual(4);
		const plain = browserPage.getByRole("textbox", { name: "Order number" });
		expect((await bounds(search)).height).toBeCloseTo((await bounds(plain)).height, 1);
	}
});
