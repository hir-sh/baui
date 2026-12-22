import { bounds } from "@e2e/bounds";
import { checkState, expect, test } from "@e2e/fixture";
import { checkRing, checkScrollFade, tall } from "@e2e/scrollFade";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Drawer from "./Drawer";

test("a modal drawer follows the reading direction and closes without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const view = h(
		"div",
		null,
		h(Button, { command: "show-modal", commandfor: "filters" }, "Filter"),
		h(
			Drawer,
			{ id: "filters", dir: "rtl", "aria-label": "Filters", style: { inlineSize: "16rem" } },
			h(Button, { command: "close", commandfor: "filters" }, "Done"),
		),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, view, colorScheme);
		await browser.bringToFront();
		const trigger = browser.getByRole("button", { name: "Filter" });
		await trigger.press("Enter");
		const panel = browser.getByRole("dialog", { name: "Filters" });
		await expect(panel).toBeVisible();
		expect((await panel.boundingBox())?.x).toBe(0);
		await panel.getByRole("button").press("Enter");
		await expect(trigger).toBeFocused();
	}
});

test("an RTL drawer opens at the right edge even on an LTR page", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			"div",
			{ dir: "ltr" },
			h(
				Drawer,
				{ dir: "rtl", edge: "start", open: true, "aria-label": "Filters", style: { inlineSize: "16rem" } },
				"Filters",
			),
		),
		colorScheme,
	);
	const gap = await page
		.getByRole("dialog")
		.evaluate((panel) => document.documentElement.clientWidth - panel.getBoundingClientRect().right);
	expect(gap).toBe(0);
});

test("a long sheet stays inside the viewport and scrolls to the last action", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			Drawer,
			{ edge: "bottom", open: true, "aria-label": "Details" },
			h("p", { style: { height: "150vh" } }, "Order"),
			h(Button, null, "Save"),
		),
		colorScheme,
	);
	const panel = page.getByRole("dialog");
	await expect(panel).toBeInViewport({ ratio: 1 });
	await page.getByRole("button").focus();
	await expect(page.getByRole("button")).toBeInViewport({ ratio: 1 });
});

test("a framed drawer keeps its title and footer in view while only the body scrolls", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 768, height: 600 });
	await openUI(
		page,
		h(
			Drawer,
			{
				closeLabel: "Close notifications",
				footer: h(Button, null, "Notification settings"),
				heading: "Notifications",
				open: true,
			},
			h("p", { style: { height: "150vh" } }, "Two replies need you."),
			h(Button, null, "Open the last reply"),
		),
		colorScheme,
	);
	const panel = page.getByRole("dialog", { name: "Notifications" });
	const last = panel.getByRole("button", { name: "Open the last reply" });
	await checkState(page);
	await expect(last).not.toBeInViewport();
	await last.focus();
	await expect(last).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("heading", { name: "Notifications" })).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("button", { name: "Close notifications" })).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("button", { name: "Notification settings" })).toBeInViewport({ ratio: 1 });
});

test("the body fades above the footer and under the header only while more waits behind them", async ({
	colorScheme,
	page,
}) => {
	const frame = { closeLabel: "Close", footer: h(Button, null, "Ship"), heading: "Order", open: true };
	await openUI(page, h(Drawer, frame, h("div", { style: tall })), colorScheme);
	await checkScrollFade(page.locator(".baui-drawer-body"));
	await expect(page.getByRole("button", { name: "Ship" })).toBeInViewport({ ratio: 1 });
});

test("the fade never covers a focused control", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 375, height: 420 });
	const names = Array.from({ length: 9 }, (_, index) => `Item ${String(index + 1)}`);
	const items = names.map((name) => h(Button, { key: name, variant: "secondary" }, name));
	const frame = { footer: h(Button, null, "Ship"), heading: "Order", open: true };
	await openUI(page, h(Drawer, frame, items), colorScheme);
	const body = page.locator(".baui-drawer-body");
	// Some browsers focus the scrolling body before the first control in it.
	await page.getByRole("button", { name: "Item 1" }).focus();
	for (const name of names) {
		await checkRing(page.getByRole("button", { name }), body);
		await page.keyboard.press("Tab");
	}
	await expect(page.getByRole("button", { name: "Ship" })).toBeFocused();
	for (const name of names.toReversed()) {
		await page.keyboard.press("Shift+Tab");
		await checkRing(page.getByRole("button", { name }), body);
	}
	// Scroll the focused control up until its ring meets the edge of the body.
	const first = page.getByRole("button", { name: "Item 1" });
	const rest = await bounds(first);
	await body.evaluate((element) => {
		element.scrollTop = 2;
	});
	expect((await bounds(first)).top).toBe(rest.top - 2);
	await checkRing(first, body);
});

test("content stays in place when the focus enters the body and the fade makes way", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 375, height: 420 });
	const frame = { closeLabel: "Close", footer: h(Button, null, "Ship"), heading: "Order", open: true };
	const field = h("input", { "aria-label": "Note", style: { marginBlock: "12rem" } });
	await openUI(page, h(Drawer, frame, field), colorScheme);
	const note = page.getByRole("textbox", { name: "Note" });
	await page.locator(".baui-drawer-body").evaluate((element) => {
		element.scrollTop = 100;
	});
	const [before, footer] = [await bounds(note), await bounds(page.getByRole("button", { name: "Ship" }))];
	await note.focus();
	expect(await bounds(note)).toEqual(before);
	expect(await bounds(page.getByRole("button", { name: "Ship" }))).toEqual(footer);
});
