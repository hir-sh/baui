import { checkState, expect, test } from "@e2e/fixture";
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
