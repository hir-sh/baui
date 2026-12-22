import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import Tag from "./Tag";

// A coarse pointer reaches the remove control beyond its visible circle.
const reach = (control: Locator) =>
	control.evaluate((element) => {
		const { bottom, left, width } = element.getBoundingClientRect();
		const below = document.elementFromPoint(left + width / 2, bottom + 6);
		return { coarse: matchMedia("(pointer: coarse)").matches, hit: below === element };
	});

// In right-to-left text the remove control sits inside the tag at its left end.
const checkEnd = async (tag: Locator, control: Locator) => {
	const [outer, inner] = await Promise.all([tag.boundingBox(), control.boundingBox()]);
	if (!outer || !inner) {
		throw new Error("Tag or remove control is not rendered");
	}
	const start = outer.x + outer.width - inner.x - inner.width;
	expect(inner.x).toBeGreaterThanOrEqual(outer.x);
	expect(start).toBeGreaterThan(inner.x - outer.x);
};

test("translated tags wrap long values and keep the remove control reachable", async ({ colorScheme, page }) => {
	const label = "الحالة: مدفوع بالكامل عبر البطاقة الائتمانية";
	const tags = h(
		"div",
		{
			dir: "rtl",
			lang: "ar",
			style: { maxInlineSize: "12rem", display: "grid", gap: "1rem", justifyItems: "start" },
		},
		h(Tag, { removeHref: "https://fixture.test/orders?status=all", removeLabel: "إزالة فلتر الحالة" }, label),
		h(Tag, { tone: "info" }, "٣ نتائج"),
	);
	await openUI(page, tags, colorScheme);
	const tag = page.locator(".baui-tag").first();
	const remove = page.getByRole("link", { name: "إزالة فلتر الحالة" });
	await expect(tag).toBeInViewport({ ratio: 1 });
	await checkTarget(remove, 24);
	await checkEnd(tag, remove);
	const { coarse, hit } = await reach(remove);
	expect(hit).toBe(coarse);
	await page.keyboard.press("Tab");
	await checkFocus(remove);
	// No Content keeps this page, so the request alone shows that the link removes the filter.
	const target = "https://fixture.test/orders?status=all";
	await page.route(target, (route) => route.fulfill({ status: 204 }));
	const removal = page.waitForRequest(target);
	await page.keyboard.press("Enter");
	await removal;
});

test("a plain tag matches the height of a badge", async ({ colorScheme, page }) => {
	const row = h(
		"div",
		{ style: { display: "flex", alignItems: "start", gap: "1rem" } },
		h(Tag, { removeLabel: "Remove Paid" }, "Paid"),
		h(Tag, null, "Archived"),
	);
	await openUI(page, row, colorScheme);
	const [removable, plain] = await Promise.all(
		["Paid", "Archived"].map(async (name) => (await page.getByText(name).boundingBox())?.height),
	);
	expect(removable).toBe(plain);
	await checkTarget(page.getByRole("button", { name: "Remove Paid" }), 24);
});

test("the remove control takes its own line before a word breaks at 200% text", async ({ colorScheme, page }) => {
	const tag = h(Tag, { onRemove: () => undefined, removeLabel: "Remove" }, "Newsletter");
	await openUI(page, h(Panel, null, tag), colorScheme);
	await enlarge(page, 320);
	await expect(page.getByRole("button", { name: "Remove" })).toBeVisible();
	expect(await brokenWords(page.locator(".baui-tag"))).toEqual([]);
});
