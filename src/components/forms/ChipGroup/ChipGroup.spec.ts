import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Chip from "@/components/forms/Chip";
import Grid from "@/components/layout/Grid";

import ChipGroup from "./ChipGroup";

test("wraps one-answer chips under the legend in a narrow right-to-left form", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const reasons = h(
		ChipGroup,
		{ legend: "لماذا تلغي الطلب؟ اختياري" },
		h(Chip, { children: "السعر مرتفع جدًا", name: "reason", required: true, type: "radio", value: "price" }),
		h(Chip, { children: "التوصيل بطيء جدًا", name: "reason", type: "radio", value: "late" }),
		h(Chip, { children: "وجدته في مكان آخر", name: "reason", type: "radio", value: "elsewhere" }),
	);
	const form = h("form", { dir: "rtl", lang: "ar", style: { maxInlineSize: "16rem" } }, reasons);
	await openUI(page, form, colorScheme);
	await expect(page.getByRole("group", { name: "لماذا تلغي الطلب؟ اختياري" })).toBeVisible();
	const price = page.getByRole("radio", { name: "السعر مرتفع جدًا" });
	await page.locator("form").evaluate((node: HTMLFormElement) => {
		node.requestSubmit();
	});
	const marked = (chip: HTMLElement) => {
		const style = getComputedStyle(chip);
		return style.boxShadow !== "none" || style.borderTopWidth === "2px";
	};
	expect(await page.locator(".baui-chip").first().evaluate(marked)).toBe(true);
	await activate(price, hasTouch);
	await expect(price).toBeChecked();
	await price.press("ArrowDown");
	await expect(page.getByRole("radio", { name: "التوصيل بطيء جدًا" })).toBeChecked();
	await expect(price).not.toBeChecked();
	const lastLine = await page
		.locator("legend")
		.evaluate(
			(legend) => legend.getBoundingClientRect().bottom - parseFloat(getComputedStyle(legend).paddingBlockEnd),
		);
	const first = await bounds(page.locator(".baui-chip").first());
	expect(first.top - lastLine).toBeCloseTo(12, 0);
	const overflow = await page.locator("form").evaluate((node) => node.scrollWidth - node.clientWidth);
	expect(overflow).toBe(0);
});

test("chips keep their height beside something taller", async ({ colorScheme, page }) => {
	const chips = h(ChipGroup, { legend: "Free on Tuesday" }, h(Chip, null, "10:30"), h(Chip, null, "13:00"));
	const tall = h("div", { style: { blockSize: "24rem" } });
	await openUI(page, h("div", null, chips, h(Grid, { columns: 2 }, tall, chips)), colorScheme);
	const heights = await page
		.locator(".baui-chip")
		.evaluateAll((all) => all.map((chip) => Math.round(chip.getBoundingClientRect().height)));
	expect(new Set(heights).size).toBe(1);
});
