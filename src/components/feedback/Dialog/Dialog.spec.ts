import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";

import Dialog from "./Dialog";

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
	const open = async () =>
		page.locator("dialog").evaluate((el: HTMLDialogElement) => {
			el.showModal();
		});
	await open();
	await expect(panel.getByRole("button", { name: "Cancel" })).toBeFocused();
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(panel).toBeHidden();
	await expect(trigger).toBeFocused();
	await open();
	await panel.getByRole("button").click();
	await expect(page.locator("dialog")).toHaveJSProperty("returnValue", "cancel");
	await expect(trigger).toBeFocused();
});

test("React state opens a modal, focuses the chosen control and hears every way it closes", async ({
	colorScheme,
	page,
}) => {
	await mountUI(
		page,
		`import { useRef, useState } from "react";
		import Dialog from "./src/components/feedback/Dialog";
		const App = () => {
			const [open, setOpen] = useState(false);
			const save = useRef(null);
			return h("div", null,
				h("button", { type: "button", onClick: () => setOpen(true) }, "Edit"),
				h("output", null, open ? "Open" : "Closed"),
				h(Dialog, { "aria-label": "Edit order", closedby: "any", initialFocus: save, modal: true, open, onOpenChange: setOpen },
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
		() => page.keyboard.press("Escape"),
		() => page.mouse.click(2, 2),
		() => dialog.getByRole("button", { name: "Cancel" }).click(),
	];
	for (const action of close) {
		await edit.click();
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole("button", { name: "Save" })).toBeFocused();
		await expect(state).toHaveText("Open");
		await action();
		await expect(dialog).toBeHidden();
		await expect(state).toHaveText("Closed");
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
