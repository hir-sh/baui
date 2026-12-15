import { activate } from "@e2e/activateChoice";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Checkbox from "./Checkbox";

test("checks the box from its label and restores the default on reset", async ({ colorScheme, hasTouch, page }) => {
	const shipping = h(Checkbox, { label: "Include shipping", name: "shipping" });
	const form = h("form", null, shipping, h("button", { type: "reset" }, "Reset"));
	await openUI(page, form, colorScheme);
	const checkbox = page.getByRole("checkbox", { name: "Include shipping" });
	await activate(page.getByText("Include shipping"), hasTouch);
	await expect(checkbox).toBeChecked();
	await activate(page.getByRole("button", { name: "Reset" }), hasTouch);
	await expect(checkbox).not.toBeChecked();
});

test("a long right-to-left label wraps beside the box and keeps its error", async ({ colorScheme, page }) => {
	const consent = h(Checkbox, {
		dir: "rtl",
		lang: "ar",
		label: "أؤكد أن ملف التصدير لا يحتوي على أي بيانات شخصية للعملاء أو الموظفين",
		description: "يُحفظ الملف لمدة سبعة أيام.",
		error: "أكّد ذلك قبل التصدير.",
		name: "consent",
		required: true,
	});
	await openUI(page, h("form", { style: { maxInlineSize: "18rem" } }, consent), colorScheme);
	const box = page.getByRole("checkbox");
	await expect(box).toHaveAccessibleDescription("يُحفظ الملف لمدة سبعة أيام. أكّد ذلك قبل التصدير.");
	await expect(page.getByRole("alert")).toHaveText("أكّد ذلك قبل التصدير.");
	await checkTarget(page.locator("label"));
	const offset = await box.evaluate((input) => {
		const text = input.nextElementSibling?.getBoundingClientRect();
		const own = input.getBoundingClientRect();
		const line = Number.parseFloat(getComputedStyle(input).lineHeight);
		return {
			lines: Math.round((text?.height ?? 0) / line),
			gap: Math.abs(own.top + own.height / 2 - ((text?.top ?? 0) + line / 2)),
			side: (text?.right ?? 0) < own.left,
		};
	});
	expect(offset.lines).toBeGreaterThan(1);
	expect(offset.gap).toBeLessThanOrEqual(1);
	expect(offset.side).toBe(true);
	await page.keyboard.press("Tab");
	await checkFocus(box);
	await page.keyboard.press("Space");
	await expect(box).toBeChecked();
});
