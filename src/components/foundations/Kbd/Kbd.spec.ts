import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Kbd from "./Kbd";

const cap = (key: Locator) =>
	key.evaluate((element) => {
		const style = getComputedStyle(element);
		return { boxed: style.borderTopStyle === "solid", height: element.getBoundingClientRect().height };
	});

test("single keys look like key caps and a combination stays on one line", async ({ colorScheme, page }) => {
	const view = h(
		"p",
		{ dir: "rtl", lang: "ar", style: { inlineSize: "9rem" } },
		"اضغط ",
		h(Kbd, null, h(Kbd, null, "Ctrl"), " + ", h(Kbd, null, "Shift"), " + ", h(Kbd, null, "K")),
		" للبحث في كل الصفحات",
	);
	await openUI(page, view, colorScheme);
	const combination = page.locator("kbd").first();
	const keys = combination.locator("kbd");
	await expect(keys).toHaveCount(3);
	expect(await cap(combination)).toMatchObject({ boxed: false });
	const single = await cap(keys.first());
	expect(single.boxed).toBe(true);
	const box = await combination.boundingBox();
	expect(box?.height ?? 0, "The combination does not wrap").toBeLessThan(single.height * 1.5);
});

test("a key keeps the order of its own language inside other text", async ({ colorScheme, page }) => {
	await openUI(page, h("p", { dir: "rtl", lang: "ar" }, "اضغط ", h(Kbd, null, "Ctrl ,")), colorScheme);
	const [letters, comma] = await page.locator("kbd").evaluate((key) => {
		const text = key.firstChild;
		return [0, 5].map((start) => {
			const range = document.createRange();
			range.setStart(text ?? key, start);
			range.setEnd(text ?? key, start + 1);
			return range.getBoundingClientRect().left;
		});
	});
	expect(comma).toBeGreaterThan(letters ?? Infinity);
});
