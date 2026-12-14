import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Dialog from "./Dialog";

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
