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

test("chips toggle natively with a tap, click or Space and cross out hidden categories", async ({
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
		await expect(chip).toHaveCSS("text-decoration-line", "line-through");
		await checkTarget(chip, 36);
		await activate(chip, hasTouch);
		await expect(post).toBeChecked();
		await expect(chip).toHaveCSS("text-decoration-line", "none");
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
