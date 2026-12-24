import { bounds } from "@e2e/bounds";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { checkRing, checkScrollFade, tall } from "@e2e/scrollFade";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Drawer from "./Drawer";

// A drawer fills a phone and floats beside the page on wider screens.
const gap = (page: Page) => ((page.viewportSize()?.width ?? 0) > 480 ? 12 : 0);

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
		await expect.poll(async () => (await panel.boundingBox())?.x).toBe(gap(browser));
		await panel.getByRole("button").press("Enter");
		await expect(trigger).toBeFocused();
	}
});

test("an RTL drawer opens at the right edge even on an LTR page, and never leaves it", async ({
	colorScheme,
	page,
}) => {
	for (const inlineSize of ["16rem", "120rem"]) {
		const place = { dir: "rtl", edge: "start", open: true, style: { inlineSize } } as const;
		const drawer = h(Drawer, { ...place, "aria-label": "Filters" }, "Filters");
		await openUI(page, h("div", { dir: "ltr" }, drawer), colorScheme);
		const { left, right } = await bounds(page.getByRole("dialog"));
		expect(await page.evaluate((x) => document.documentElement.clientWidth - x, right)).toBe(gap(page));
		expect(left).toBeGreaterThanOrEqual(gap(page));
	}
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
	const settings = panel.getByRole("button", { name: "Notification settings" });
	await expect(settings).toBeInViewport({ ratio: 1 });
});

test("the actions stay at the bottom of a short drawer, side by side with the main action last", async ({
	colorScheme,
	page,
}) => {
	const footer = [h(Button, { key: "reset" }, "Reset"), h(Button, { key: "done" }, "Done")];
	await openUI(page, h(Drawer, { footer, heading: "Filters", open: true }, "Ready to ship"), colorScheme);
	const panel = await bounds(page.getByRole("dialog"));
	const reset = await bounds(page.getByRole("button", { name: "Reset" }));
	const done = await bounds(page.getByRole("button", { name: "Done" }));
	expect(reset.top).toBe(done.top);
	expect(reset.right).toBeLessThan(done.left);
	// Only the drawer's padding is left at the end of the row and below it.
	expect(panel.bottom - done.bottom).toBeLessThanOrEqual(33);
	expect(panel.right - done.right).toBeLessThanOrEqual(33);
});

test("the body fades above the footer and under the header only while more waits behind them", async ({
	colorScheme,
	page,
}) => {
	const frame = { closeLabel: "Close", footer: h(Button, null, "Ship"), heading: "Order", open: true };
	await openUI(page, h(Drawer, frame, h("div", { style: tall })), colorScheme);
	await checkScrollFade(page.locator(".baui-dialog-body"));
	await expect(page.getByRole("button", { name: "Ship" })).toBeInViewport({ ratio: 1 });
});

test("the fade never covers a focused control", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 375, height: 420 });
	const names = Array.from({ length: 9 }, (_, index) => `Item ${String(index + 1)}`);
	const items = names.map((name) => h(Button, { key: name, variant: "secondary" }, name));
	const frame = { footer: h(Button, null, "Ship"), heading: "Order", open: true };
	await openUI(page, h(Drawer, frame, items), colorScheme);
	const body = page.locator(".baui-dialog-body");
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
	await page.locator(".baui-dialog-body").evaluate((element) => {
		element.scrollTop = 100;
	});
	const [before, footer] = [await bounds(note), await bounds(page.getByRole("button", { name: "Ship" }))];
	await note.focus();
	expect(await bounds(note)).toEqual(before);
	expect(await bounds(page.getByRole("button", { name: "Ship" }))).toEqual(footer);
});

// An order opens in a drawer, and its refund in a dialog above it. Both show their result in the app's one toast.
const mountOrder = async (page: Page, colorScheme?: string | null) =>
	mountUI(
		page,
		`import { useState } from "react";
		import { Button, createToasts, Dialog, Drawer, Navbar, Shell, Toast } from "./src";
		const toasts = createToasts();
		const show = (message) => () => toasts.show(message, {
			action: { label: "Undo", onAction: () => toasts.show("Restored") }, duration: Infinity,
		});
		const App = () => {
			const [order, setOrder] = useState(false);
			const [refund, setRefund] = useState(false);
			return h(Shell, null,
				h(Navbar, { "aria-label": "Store", position: "bottom" }, h("a", { href: "#orders" }, "Orders")),
				h(Button, { onClick: () => setOrder(true) }, "Order"),
				h(Toast, { dismissLabel: "Dismiss", toasts }),
				order && h(Drawer, { closeLabel: "Close order", closedby: "any", footer: h(Button, null, "Ship"), heading: "Order #1047", modal: true, onOpenChange: setOrder, open: true },
					h(Button, { onClick: show("Order archived") }, "Archive"),
					h(Button, { onClick: () => setRefund(true) }, "Refund"),
					h(Dialog, { "aria-label": "Refund order", modal: true, onOpenChange: setRefund, open: refund },
						h(Button, { onClick: show("Shipping refunded") }, "Refund shipping"),
						h(Button, { onClick: () => setOrder(false) }, "Close all"))));
		};
		render(h(App));`,
		colorScheme,
	);

test("a toast covers a modal drawer, and its buttons work without closing it", async ({ colorScheme, page }) => {
	await mountOrder(page, colorScheme);
	const toast = page.getByRole("status");
	const drawer = page.getByRole("dialog", { name: "Order #1047" });
	await page.getByRole("button", { name: "Order", exact: true }).click();
	await drawer.getByRole("button", { name: "Archive" }).click();
	await expect(toast).toContainText("Order archived");
	await expect(toast).toBeInViewport({ ratio: 1 });
	await checkState(page);
	// The message keeps clear of the footer. A trial click fails if anything covers the button.
	await drawer.getByRole("button", { name: "Ship" }).click({ trial: true });
	await toast.getByText("Order archived").click();
	await toast.getByRole("button", { name: "Undo" }).click();
	await expect(toast).toHaveText("Restored");
	await expect(drawer).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(drawer).toBeHidden();
	await expect(toast).toHaveText("Restored");
});

test("a toast follows nested dialogs and outlives them", async ({ colorScheme, page }) => {
	await mountOrder(page, colorScheme);
	const toast = page.getByRole("status");
	const refund = page.getByRole("dialog", { name: "Refund order" });
	await page.getByRole("button", { name: "Order", exact: true }).click();
	await page.getByRole("button", { name: "Refund" }).click();
	await refund.getByRole("button", { name: "Refund shipping" }).click();
	await expect(toast).toContainText("Shipping refunded");
	await toast.getByRole("button", { name: "Undo" }).click();
	await expect(toast).toHaveText("Restored");
	await page.keyboard.press("Escape");
	await expect(refund).toBeHidden();
	await page.getByRole("button", { name: "Archive" }).click();
	await expect(toast).toHaveText("Restored");
	await toast.getByRole("button", { name: "Dismiss" }).click();
	await expect(toast).toContainText("Order archived");
	await page.getByRole("button", { name: "Refund" }).click();
	await refund.getByRole("button", { name: "Close all" }).click();
	await expect(page.getByRole("dialog")).toHaveCount(0);
	await toast.getByRole("button", { name: "Undo" }).click();
	await expect(toast).toHaveText("Restored");
});
