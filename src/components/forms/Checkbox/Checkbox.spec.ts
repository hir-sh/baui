import { activate } from "@e2e/activateChoice";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Radio from "@/components/forms/Radio";
import Switch from "@/components/forms/Switch";
import Panel from "@/components/layout/Panel";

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

test("a label moves under its box before a word breaks at 200% text", async ({ colorScheme, page }) => {
	const label = "Store newsletter";
	await openUI(page, h(Panel, null, h(Checkbox, { label })), colorScheme);
	await enlarge(page, 320);
	const name = page.getByText(label);
	expect(await brokenWords(name)).toEqual([]);
	const [words, box] = await Promise.all([bounds(name), bounds(page.getByRole("checkbox", { name: label }))]);
	expect(words.top).toBeGreaterThanOrEqual(box.bottom);
});

test("a note below a label keeps whole words at 200% text", async ({ colorScheme, page }) => {
	const choice = h(Checkbox, { description: "Only unopened items", label: "Refund" });
	await openUI(page, h(Panel, null, choice), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.getByText("Only unopened items"))).toEqual([]);
});

test("forced colors put dashes around an invalid control, and the focus ring takes their place", async ({
	forcedColors,
	page,
}) => {
	const rows = [Checkbox, Radio, Switch].flatMap((control, kind) => [
		h(control, { key: `valid ${String(kind)}`, label: "Valid", name: `valid ${String(kind)}` }),
		h(control, {
			"aria-invalid": true,
			key: `wrong ${String(kind)}`,
			label: "Wrong",
			name: `wrong ${String(kind)}`,
		}),
	]);
	await openUI(page, h("form", null, rows), "light");
	await page.emulateMedia({ forcedColors: "active" });
	for (const box of await page.getByLabel("Valid").all()) {
		await expect(box).toHaveCSS("outline-style", "none");
	}
	for (const box of await page.getByLabel("Wrong").all()) {
		await expect(box).toHaveCSS("outline-style", "dashed");
		await page.keyboard.press("Tab");
		await page.keyboard.press("Tab");
		await checkFocus(box);
		await expect(box).toHaveCSS("outline-style", "solid");
	}
	await page.emulateMedia({ forcedColors });
});
