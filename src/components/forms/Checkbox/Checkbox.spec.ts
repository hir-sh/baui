import { activate } from "@e2e/activateChoice";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Checkbox from "./Checkbox";

test("checks the box from its label and restores the default on reset", async ({ colorScheme, hasTouch, page }) => {
	const shipping = h(Checkbox, { label: "Include shipping", name: "shipping" });
	const form = h("form", null, shipping, h("button", { type: "reset" }, "Reset"));
	await openUI(page, form, colorScheme);
	const checkbox = page.getByRole("checkbox", { name: "Include shipping" });
	await activate(page.getByText("Include shipping"), hasTouch);
	await expect(checkbox).toBeChecked();
	await activate(page.getByRole("button", { name: "Reset" }), hasTouch);
	await expect(checkbox).not.toBeChecked();
});
