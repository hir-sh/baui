import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Choice from "./Choice";

test("hiding a control also hides its label and removes the row from tab order", async ({ colorScheme, page }) => {
	const hidden = h(Choice, { type: "checkbox", label: "Internal details", hidden: true });
	const visible = h(Choice, { type: "checkbox", label: "Public details" });
	await openUI(page, h("form", null, hidden, visible), colorScheme);
	await expect(page.getByText("Internal details")).toBeHidden();
	await page.keyboard.press("Tab");
	await expect(page.getByRole("checkbox", { name: "Public details" })).toBeFocused();
});
