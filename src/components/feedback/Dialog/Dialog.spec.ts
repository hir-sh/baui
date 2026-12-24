import { bounds } from "@e2e/bounds";
import { enlarge } from "@e2e/brokenWords";
import { checkOverlayMotion } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Dialog from "./Dialog";

const showModal = async (page: Page) =>
	page.locator("dialog").evaluate((element: HTMLDialogElement) => {
		element.showModal();
	});

const press = async (page: Page, touch: boolean) => {
	await (touch ? page.touchscreen.tap(2, 2) : page.mouse.click(2, 2));
};

test("native commands open and close a modal without submitting the surrounding form", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const controls = h(
		"form",
		null,
		h(Button, { command: "show-modal", commandfor: "preview" }, "Preview"),
		h(
			Dialog,
			{ id: "preview", "aria-label": "Invoice", closedby: "any" },
			h(Button, { command: "close", commandfor: "preview" }, "Done"),
		),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, controls, colorScheme);
		await browser.bringToFront();
		const trigger = browser.getByRole("button", { name: "Preview" });
		await trigger.press("Enter");
		const modal = browser.getByRole("dialog", { name: "Invoice" });
		await expect(modal).toBeVisible();
		await modal.getByRole("button").press("Space");
		await expect(trigger).toBeFocused();
		await trigger.press("Enter");
		await expect(modal).toBeVisible();
		await browser.mouse.click(2, 2);
		await expect(modal).toBeHidden();
		await expect(browser).toHaveURL("https://fixture.test/");
	}
});

test("the modal returns focus after Escape or a form decision", async ({ colorScheme, page }) => {
	const form = h("form", { method: "dialog" }, h("button", { value: "cancel" }, "Cancel"));
	const dialog = h(Dialog, { "aria-labelledby": "confirm" }, h("h2", { id: "confirm" }, "Remove this report?"), form);
	await openUI(page, h("div", null, h("button", null, "Remove"), dialog), colorScheme);
	const trigger = page.getByRole("button", { name: "Remove" });
	const panel = page.getByRole("dialog", { name: "Remove this report?" });
	await trigger.focus();
	await showModal(page);
	await expect(panel.getByRole("button", { name: "Cancel" })).toBeFocused();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(panel).toBeHidden();
	await expect(trigger).toBeFocused();
	await showModal(page);
	await panel.getByRole("button").click();
	await expect(page.locator("dialog")).toHaveJSProperty("returnValue", "cancel");
	await expect(trigger).toBeFocused();
});

test("React state opens a modal, focuses the chosen control and hears why it closes", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	await mountUI(
		page,
		`import { useRef, useState } from "react";
		import Dialog from "./src/components/feedback/Dialog";
		const App = () => {
			const [open, setOpen] = useState(false);
			const [reason, setReason] = useState("");
			const change = (next, why) => { setOpen(next); setReason(why); };
			const save = useRef(null);
			return h("div", null,
				h("button", { type: "button", onClick: () => setOpen(true) }, "Edit"),
				h("output", null, open ? "Open" : \`Closed by \${reason}\`),
				h(Dialog, { "aria-label": "Edit order", closedby: "any", initialFocus: save, modal: true, open, onOpenChange: change },
					h("form", { method: "dialog" },
						h("button", null, "Cancel"),
						h("button", { ref: save, type: "button" }, "Save"))));
		};
		render(h(App));`,
		colorScheme,
	);
	const edit = page.getByRole("button", { name: "Edit" });
	const dialog = page.getByRole("dialog", { name: "Edit order" });
	const state = page.getByRole("status");
	const close = [
		["escape", () => page.keyboard.press("Escape")],
		["outside", () => press(page, hasTouch)],
		["close", () => dialog.getByRole("button", { name: "Cancel" }).click()],
		["escape", () => page.keyboard.press("Escape")],
	] as const;
	for (const [reason, action] of close) {
		await edit.click();
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("button", { name: "Save" })).toBeFocused();
		await expect(state).toHaveText("Open");
		await action();
		await expect(dialog).toBeHidden();
		await expect(state).toHaveText(`Closed by ${reason}`);
		await expect(edit).toBeFocused();
	}
});

test("Escape closes only the inner of two dialogs that React keeps open", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { useState } from "react";
		import Dialog from "./src/components/feedback/Dialog";
		const App = () => {
			const [order, setOrder] = useState(false);
			const [refund, setRefund] = useState(false);
			return h("div", null,
				h("button", { type: "button", onClick: () => setOrder(true) }, "Order"),
				h(Dialog, { "aria-label": "Order", modal: true, open: order, onOpenChange: setOrder },
					h("button", { type: "button", onClick: () => setRefund(true) }, "Refund"),
					h(Dialog, { "aria-label": "Refund", modal: true, open: refund, onOpenChange: setRefund },
						h("button", { type: "button" }, "Confirm"))));
		};
		render(h(App));`,
		colorScheme,
	);
	const order = page.getByRole("dialog", { name: "Order" });
	const refund = page.getByRole("dialog", { name: "Refund" });
	await page.getByRole("button", { name: "Order" }).click();
	await order.getByRole("button", { name: "Refund" }).click();
	await expect(refund).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(refund).toBeHidden();
	await expect(order).toBeVisible();
	await page.keyboard.press("Escape");
	await expect(order).toBeHidden();
});

test("a framed dialog keeps its heading and actions in view and submits the form in its body", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 768, height: 600 });
	const form = h(
		"form",
		{ id: "terms", method: "dialog" },
		h("p", { style: { height: "150vh" } }, "Prices include shipping."),
		h("label", null, h("input", { name: "agree", required: true, type: "checkbox" }), "I agree"),
	);
	const footer = [
		h(Button, { command: "close", commandfor: "order", key: "back", variant: "secondary" }, "Back"),
		h(Button, { form: "terms", key: "order", type: "submit", value: "order" }, "Order"),
	];
	const frame = { closeLabel: "Close", footer, heading: "Terms", id: "order" };
	await openUI(page, h(Dialog, frame, form), colorScheme);
	await showModal(page);
	const panel = page.getByRole("dialog", { name: "Terms" });
	const agree = panel.getByRole("checkbox");
	await checkState(page);
	await expect(agree).not.toBeInViewport();
	await agree.check();
	await expect(agree).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("heading")).toBeInViewport({ ratio: 1 });
	await expect(panel.getByRole("button", { name: "Close" })).toBeInViewport({ ratio: 1 });
	// Zoomed in to 400%, the header and footer would leave no room for the body.
	await page.setViewportSize({ width: 320, height: 256 });
	await panel.getByRole("button", { name: "Close" }).focus();
	await agree.focus();
	await expect(agree).toBeInViewport({ ratio: 1 });
	// With large text on a phone, the footer follows the form, so nobody orders without seeing all of it.
	await enlarge(page);
	await panel.evaluate((element) => {
		element.scrollTop = 0;
	});
	await expect(panel.getByRole("heading")).toBeInViewport();
	await expect(panel.getByRole("button", { name: "Order" })).not.toBeInViewport();
	await panel.getByRole("button", { name: "Order" }).click();
	await expect(panel).toBeHidden();
	await expect(page.locator("dialog")).toHaveJSProperty("returnValue", "order");
});

test("a dialog takes and returns the focus at once, while it still moves", async ({ colorScheme, page }) => {
	const opener = h(Button, { command: "show-modal", commandfor: "review" }, "Review");
	const review = h(Dialog, { closeLabel: "Close", heading: "Ship this order today?", id: "review" });
	const view = h("div", null, opener, h(Button, null, "Next"), review);
	await checkOverlayMotion(() => openUI(page, view, colorScheme), page.locator("dialog"), ["Review", "Next"]);
	await expect(page.getByRole("button", { name: "Review" })).toBeFocused();
});

test("a toast keeps clear of the footer of the dialog on top, not of one below it", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { Button, createToasts, Drawer, Toast } from "./src";
		const toasts = createToasts();
		const copied = () => toasts.show("Link copied", { duration: Infinity });
		render(h("div", null,
			h(Drawer, { id: "share", edge: "bottom", footer: h(Button, { onClick: copied }, "Copy link"), heading: "Share" }),
			h(Drawer, { id: "order", footer: h(Button, { command: "show-modal", commandfor: "share" }, "Share"), heading: "Order" }),
			h(Button, { command: "show-modal", commandfor: "order" }, "Open"),
			h(Toast, { toasts })));`,
		colorScheme,
	);
	await page.getByRole("button", { name: "Open" }).click();
	await page.getByRole("button", { name: "Share" }).click();
	const copy = page.getByRole("button", { name: "Copy link" });
	await copy.click();
	await expect(page.getByRole("status")).toBeInViewport({ ratio: 1 });
	const [toast, button] = [await bounds(page.getByRole("status")), await bounds(copy)];
	expect(toast.bottom).toBeLessThanOrEqual(button.top);
	await page.setViewportSize({ width: 390, height: 844 });
	const [above, sheet] = [
		await bounds(page.getByRole("status")),
		await bounds(page.getByRole("dialog", { name: "Share" })),
	];
	expect(above.bottom, "On a phone it covers no part of the sheet").toBeLessThanOrEqual(sheet.top);
});

test("a dialog comes up from the bottom of a phone and centers on wider screens", async ({ colorScheme, page }) => {
	await openUI(page, h(Dialog, { "aria-label": "Order" }, h(Button, null, "Ship")), colorScheme);
	await showModal(page);
	const panel = page.getByRole("dialog", { name: "Order" });
	for (const [width, height] of [
		[390, 700],
		[700, 390],
	] as const) {
		await page.setViewportSize({ width, height });
		const { bottom, left, right, top } = await bounds(panel);
		const beside = { left: Math.round(left), right: Math.round(width - right) };
		expect(beside).toEqual(width === 390 ? { left: 0, right: 0 } : { left: 110, right: 110 });
		expect(Math.round(bottom)).toBe(width === 390 ? height : Math.round(height - top));
		await expect(panel, "Forced colors need this edge").toHaveCSS("border-top-width", "1px");
	}
	await checkState(page);
});
