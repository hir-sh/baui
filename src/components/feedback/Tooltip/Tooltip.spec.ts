import { checkAnchored, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { createElement } from "react";

import Tooltip from "./Tooltip";

const activate = async (button: Locator, touch: boolean) => {
	if (touch) {
		await button.tap();
	} else {
		await button.press("Space");
	}
};

test("static tooltip supports touch, keyboard activation and light dismissal", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const tip = "Includes taxes and delivery";
	await openUI(page, createElement(Tooltip, { tip }, "Total"), colorScheme);
	const button = page.getByRole("button", { name: "Total" });
	const tooltip = page.getByRole("tooltip");
	await checkTarget(button);
	await expect(tooltip).toBeHidden();
	await activate(button, hasTouch);
	await expect(tooltip).toHaveText(tip);
	await expect(tooltip).toBeInViewport({ ratio: 1 });
	await checkState(page);
	// The tip sits above its trigger and may cover the heading, so dismiss from the empty page corner.
	await page.mouse.click(1, (page.viewportSize()?.height ?? 2) - 1);
	await expect(tooltip).toBeHidden();
});

test("React shows a hoverable hint or a keyboard hint without transferring focus", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Tooltip from "./src/components/feedback/Tooltip";
		render(h(Tooltip, { tip: "After tax" }, "Total"));`,
		colorScheme,
	);
	const invoker = page.getByRole("button", { name: "Total" });
	const hint = page.getByRole("tooltip");
	await invoker.hover();
	await expect(hint).toBeVisible();
	await hint.hover();
	await expect(hint).toBeVisible();
	await page.getByRole("heading").hover();
	await expect(hint).toBeHidden();
	await page.keyboard.press("Tab");
	await expect(invoker).toBeFocused();
	await expect(hint).toHaveText("After tax");
	await page.keyboard.press("Escape");
	await expect(hint).toBeHidden();
	await expect(invoker).toBeFocused();
});

const tips = {
	ltr: { name: "Net", side: "top", tip: "Before tax and shipping" },
	rtl: { name: "الإجمالي", side: "bottom", tip: "يشمل الضرائب" },
} as const;

// The trigger sits in the middle, with room for a centered tip on either side.
const row = (dir: "ltr" | "rtl") =>
	createElement(
		"div",
		{ dir, lang: dir === "rtl" ? "ar" : "en", style: { display: "flex", justifyContent: "center" } },
		createElement(Tooltip, { side: tips[dir].side, tip: tips[dir].tip }, tips[dir].name),
	);

// Chromium and WebKit center the tip on its trigger. Firefox does so only where the tip's
// direction matches the page's. Returns the side each tip took.
const openEach = async (page: Page, root: "ltr" | "rtl", open: (trigger: Locator) => Promise<void>) => {
	const centers = (dir: string) => dir === root || page.context().browser()?.browserType().name() !== "firefox";
	const sides = [];
	for (const dir of ["ltr", "rtl"] as const) {
		const trigger = page.getByRole("button", { name: tips[dir].name });
		await open(trigger);
		const tip = page.getByRole("tooltip");
		await expect(tip).toHaveText(tips[dir].tip);
		sides.push(await checkAnchored(tip, trigger, centers(dir)));
		await page.keyboard.press("Escape");
		await expect(tip).toBeHidden();
	}
	return sides;
};

// Each tip keeps its preferred side: the left-to-right one above, the right-to-left one below.
const preferred = [tips.ltr.side, tips.rtl.side];

const press = (trigger: Locator) => trigger.press("Enter");

test("the tip keeps to its preferred side beside its trigger in either direction, with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = createElement(
		"div",
		{ style: { display: "grid", gap: "8rem", paddingBlock: "5rem" } },
		row("ltr"),
		row("rtl"),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await browser.bringToFront();
		expect(await openEach(browser, "ltr", press)).toEqual(preferred);
	}
	// A right-to-left page, with a left-to-right row inside it.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	expect(await openEach(page, "rtl", press)).toEqual(preferred);
});

test("React anchors hover and keyboard tips in either direction", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Tooltip from "./src/components/feedback/Tooltip";
		const row = (dir, name, side, tip) => h("div", { dir, style: { display: "flex", justifyContent: "center" } },
			h(Tooltip, { side, tip }, name));
		render(h("div", { style: { display: "grid", gap: "8rem", paddingBlock: "5rem" } },
			row("ltr", ${JSON.stringify(tips.ltr.name)}, "top", ${JSON.stringify(tips.ltr.tip)}),
			row("rtl", ${JSON.stringify(tips.rtl.name)}, "bottom", ${JSON.stringify(tips.rtl.tip)})));`,
		colorScheme,
	);
	expect(await openEach(page, "ltr", (trigger) => trigger.hover())).toEqual(preferred);
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	// Move the pointer away so only focus shows the tips. Tab reaches the left-to-right trigger first.
	await page.mouse.move(0, 0);
	expect(await openEach(page, "rtl", () => page.keyboard.press("Tab"))).toEqual(preferred);
});
