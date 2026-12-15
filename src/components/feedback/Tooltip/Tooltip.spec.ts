import { checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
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

// Without anchor positioning the tip stays centered in the viewport, which the test accepts.
const placement = (button: HTMLElement, side: string) => {
	const tip = document.querySelector(".baui-tooltip:popover-open > span")?.getBoundingClientRect();
	const box = button.getBoundingClientRect();
	if (!tip || !CSS.supports("position-area: top span-all") || !CSS.supports("justify-self: anchor-center")) {
		return Boolean(tip);
	}
	const beside = side === "top" ? tip.bottom <= box.top : tip.top >= box.bottom;
	return beside && tip.left <= box.right && tip.right >= box.left;
};

test("the tip keeps to its preferred side and its trigger in both directions", async ({ colorScheme, page }) => {
	const view = createElement(
		"div",
		{ style: { display: "grid", gap: "8rem", justifyItems: "end", paddingBlock: "5rem" } },
		createElement(Tooltip, { tip: "Before tax and shipping" }, "Net"),
		createElement(
			"div",
			{ dir: "rtl", lang: "ar", style: { justifySelf: "stretch" } },
			createElement(Tooltip, { side: "bottom", tip: "يشمل الضرائب" }, "الإجمالي"),
		),
	);
	await openUI(page, view, colorScheme);
	for (const [name, side] of [
		["Net", "top"],
		["الإجمالي", "bottom"],
	] as const) {
		const trigger = page.getByRole("button", { name });
		await trigger.press("Enter");
		const tip = page.getByRole("tooltip");
		await expect(tip).toBeInViewport({ ratio: 1 });
		expect(await trigger.evaluate(placement, side)).toBe(true);
		await page.keyboard.press("Escape");
		await expect(tip).toBeHidden();
	}
});
