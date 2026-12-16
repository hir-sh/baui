import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement as h } from "react";

import Rating from "./Rating";

const labels = ["1 star", "2 stars", "3 stars", "4 stars", "5 stars"];
const view = (dir: "ltr" | "rtl") =>
	h(
		"form",
		{ "aria-label": "Feedback", dir },
		h(Rating, { "aria-label": "Rate order", defaultValue: 2, labels, name: "rating" }),
	);
const filled = async (group: Locator) =>
	group.locator("svg").evaluateAll((stars) => stars.map((star) => getComputedStyle(star).fill !== "none"));

test("stars fill up to the choice, which presses and arrow keys change with or without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const current of [noScripts, page]) {
		await openUI(current, view("ltr"), colorScheme);
		const group = current.getByRole("group", { name: "Rate order" });
		const star = (name: string) => current.getByRole("radio", { name });
		await expect(star("2 stars")).toBeChecked();
		expect(await filled(group)).toEqual([true, true, false, false, false]);
		await checkTarget(group.locator("label").first());
		await activate(group.locator("label").nth(3), hasTouch);
		await expect(star("4 stars")).toBeChecked();
		await current.keyboard.press("ArrowLeft");
		await expect(star("3 stars")).toBeChecked();
		await expect(star("3 stars")).toBeFocused();
		await current.mouse.move(0, 0);
		expect(await filled(group)).toEqual([true, true, true, false, false]);
	}
});

// Pointers that hover preview the rating a press would give. Touch screens skip the preview.
const preview = async (page: Page, group: Locator, hasTouch: boolean) => {
	if (hasTouch) {
		return;
	}
	await group.locator("label").nth(3).hover();
	await expect.poll(async () => filled(group)).toEqual([true, true, true, true, false]);
	await page.mouse.move(0, 0);
	await expect.poll(async () => filled(group)).toEqual([true, true, false, false, false]);
};

test("right-to-left text puts the first star on the right and fills from there", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await openUI(page, view("rtl"), colorScheme);
	const group = page.getByRole("group", { name: "Rate order" });
	const [first, last] = await Promise.all([
		group.locator("label").first().boundingBox(),
		group.locator("label").last().boundingBox(),
	]);
	expect(first?.x ?? 0).toBeGreaterThan(last?.x ?? 0);
	expect(await filled(group)).toEqual([true, true, false, false, false]);
	await preview(page, group, hasTouch);
});
