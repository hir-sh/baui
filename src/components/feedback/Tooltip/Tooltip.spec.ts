import { bounds, textBounds } from "@e2e/bounds";
import { checkAnchored, checkTarget, directions } from "@e2e/checks";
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

test("the words line up with the text around them while the room to tap reaches past them", async ({
	colorScheme,
	page,
}) => {
	const view = createElement(
		"div",
		{ style: { display: "grid", justifyItems: "start" } },
		createElement("p", null, "Price"),
		createElement(Tooltip, { tip: "Includes tax" }, "Total including shipping"),
		createElement(Tooltip, { tip: "Includes tax", variant: "secondary" }, "Details"),
	);
	await openUI(page, view, colorScheme);
	const [quiet, details] = [
		page.getByRole("button", { name: "Total including shipping" }),
		page.getByRole("button", { name: "Details" }),
	];
	const price = await textBounds(page.getByText("Price"));
	expect((await textBounds(quiet)).left).toBeCloseTo(price.left, 0);
	await checkTarget(quiet);
	expect((await bounds(details)).left).toBeCloseTo(price.left, 0);
	await checkTarget(details);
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

// The box around a tip is transparent and can be wider than the part people see.
const checkTip = (tip: Locator, trigger: Locator, centered: boolean) =>
	checkAnchored(tip, trigger, centered, tip.locator("> span"));

const boxOf = async (part: Locator) => {
	const box = await part.boundingBox();
	if (!box) {
		throw new Error("Tip or trigger is not rendered");
	}
	return box;
};

// Each tip centers on its trigger. Returns the side each tip took.
const openEach = async (page: Page, open: (trigger: Locator) => Promise<void>) => {
	const sides = [];
	for (const dir of ["ltr", "rtl"] as const) {
		const trigger = page.getByRole("button", { name: tips[dir].name });
		await open(trigger);
		const tip = page.getByRole("tooltip");
		await expect(tip).toHaveText(tips[dir].tip);
		sides.push(await checkTip(tip, trigger, true));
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
		expect(await openEach(browser, press)).toEqual(preferred);
	}
	// A right-to-left page, with a left-to-right row inside it.
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	expect(await openEach(page, press)).toEqual(preferred);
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
	expect(await openEach(page, (trigger) => trigger.hover())).toEqual(preferred);
	await page.locator("html").evaluate((root) => {
		root.setAttribute("dir", "rtl");
	});
	// Move the pointer away so only focus shows the tips. Tab reaches the left-to-right trigger first.
	await page.mouse.move(0, 0);
	expect(await openEach(page, () => page.keyboard.press("Tab"))).toEqual(preferred);
});

// Triggers along one edge of the screen: at both ends and in the middle.
const bar = (dir: string, side: "top" | "bottom") =>
	createElement(
		"div",
		{
			dir,
			style: {
				position: "fixed",
				insetInline: "1rem",
				[side === "top" ? "insetBlockStart" : "insetBlockEnd"]: "0.25rem",
				display: "flex",
				justifyContent: "space-between",
			},
		},
		["Net", "Tax", "Sum"].map((name) => createElement(Tooltip, { key: name, side, tip: tips.ltr.tip }, name)),
	);

for (const [side, other] of [
	["top", "bottom"],
	["bottom", "top"],
] as const) {
	test(`a tip without room at the ${side} of the screen flips in every mix of directions, with or without scripts`, async ({
		colorScheme,
		noScripts,
		page,
	}) => {
		for (const browser of [noScripts, page]) {
			for (const [root, dir] of directions) {
				await openUI(browser, bar(dir, side), colorScheme, root);
				await browser.bringToFront();
				for (const name of ["Net", "Tax", "Sum"]) {
					const trigger = browser.getByRole("button", { name });
					await press(trigger);
					const tip = browser.getByRole("tooltip");
					expect(await checkTip(tip, trigger, name === "Tax"), `${dir} in ${root}`).toBe(other);
					await browser.keyboard.press("Escape");
					await expect(tip).toBeHidden();
				}
			}
		}
	});
}

test("a tip stays open while the pointer moves onto it and leaves the page beside it usable", async ({
	colorScheme,
	page,
}) => {
	await mountUI(
		page,
		`import Tooltip from "./src/components/feedback/Tooltip";
		render(h("div", { dir: "rtl", style: { display: "flex", justifyContent: "center", paddingBlock: "5rem" } },
			h(Tooltip, { tip: "After tax" }, "Total")));`,
		colorScheme,
	);
	const trigger = page.getByRole("button", { name: "Total" });
	const tip = page.getByRole("tooltip");
	await trigger.hover();
	const [from, to] = [await boxOf(trigger), await boxOf(tip.locator("> span"))];
	const x = from.x + from.width / 2;
	// One pixel at a time, so the pointer crosses the gap instead of skipping it.
	for (let y = from.y + 2; y > to.y + to.height / 2; y -= 1) {
		await page.mouse.move(x, y);
	}
	await expect(tip).toBeVisible();
	const beside = await page.evaluate(
		([left, top]) => document.elementFromPoint(left, top)?.closest('[role="tooltip"]') ?? null,
		[to.x - 4, to.y + to.height / 2] as const,
	);
	expect(beside, "The page beside the tip takes the pointer").toBeNull();
});
