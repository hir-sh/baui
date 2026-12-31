import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import CategoryFilter from "./CategoryFilter";

const filter = h(CategoryFilter, {
	categories: [
		{ id: "post", label: "Post", tone: "blue" },
		{ id: "site", label: "Website change with a long translated name", tone: "mint" },
	],
	hidden: ["post"],
	label: "Show categories",
	onChange: () => undefined,
});

const activate = async (chip: Locator, touch: boolean) => {
	if (touch) {
		await chip.tap();
	} else {
		await chip.click();
	}
};

test("chips toggle natively with a tap, click or Space and leave an outline of hidden categories", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const target of [noScripts, page]) {
		await openUI(target, filter, colorScheme);
		const post = target.getByRole("checkbox", { name: "Post" });
		const chip = target.locator("label", { has: post });
		await expect(post).not.toBeChecked();
		await expect(chip).toHaveCSS("background-color", /, 0\)$/u);
		await checkTarget(chip, 36);
		await activate(chip, hasTouch);
		await expect(post).toBeChecked();
		await expect(chip).not.toHaveCSS("background-color", /, 0\)$/u);
	}
	await page.getByRole("checkbox", { name: "Post" }).focus();
	await page.keyboard.press("Tab");
	const site = page.getByRole("checkbox", { name: /^Website change/u });
	await expect(site).toBeFocused();
	await expect(page.locator("label", { has: site })).toHaveCSS("outline-width", /^(?!0px$).+px$/u);
	await page.keyboard.press("Space");
	await expect(site).not.toBeChecked();
});

test("a category moves its icon above before its name breaks at 200% text", async ({ colorScheme, page }) => {
	const category = { icon: h("svg", { viewBox: "0 0 24 24" }), id: "sale", label: "Sales", tone: "blue" } as const;
	const names = h(CategoryFilter, {
		categories: [category, { ...category, id: "site", label: "Shipping" }],
		hidden: [],
		label: "Show categories",
		onChange: () => undefined,
	});
	await openUI(page, h(Panel, null, names), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.locator(".baui-panel"))).toEqual([]);
});

test("on a phone the categories share one row that scrolls, and the page keeps its width", async ({
	colorScheme,
	page,
}) => {
	const tones = ["blue", "peach", "pink", "mint", "yellow"] as const;
	const categories = tones.map((tone) => ({ id: tone, label: `Kind ${tone}`, tone }));
	const names = h(CategoryFilter, { categories, hidden: [], label: "Show categories", onChange: () => undefined });
	// As wide as the panel of a calendar on a phone of 360 pixels.
	await openUI(page, h(Panel, { style: { maxWidth: "20.5rem" } }, names), colorScheme);
	const last = page.locator("label").last();
	const tops = () => page.locator("label").evaluateAll((all) => all.map((node) => node.getBoundingClientRect().top));
	expect(new Set(await tops()).size).toBe(1);
	const row = page.locator(".baui-category-row");
	expect(await row.evaluate((node) => node.scrollWidth > node.clientWidth)).toBe(true);
	await page.getByRole("checkbox").last().focus();
	await expect(last).toBeInViewport({ ratio: 1 });
	await row.evaluate((node) => {
		node.scrollLeft = 0;
	});
	await page.getByRole("checkbox").nth(3).focus();
	const [chip, edge] = [await bounds(page.locator("label").nth(3)), await bounds(row)];
	expect(chip.right, "A name that comes into view stands clear of the fade").toBeLessThan(edge.right - 28);
	expect(await page.evaluate(() => document.scrollingElement?.scrollLeft)).toBe(0);
});
