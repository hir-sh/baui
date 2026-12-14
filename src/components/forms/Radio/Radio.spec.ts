import { activate } from "@e2e/activateChoice";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Radio from "./Radio";

test("selects a standalone radio from its label and skips disabled options with arrows", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const delivery = h(
		"fieldset",
		null,
		h("legend", null, "Delivery"),
		h(Radio, { label: "Standard", name: "method", value: "standard" }),
		h(Radio, { label: "Express", name: "method", value: "express", disabled: true }),
		h(Radio, { label: "Pickup", name: "method", value: "pickup" }),
	);
	await openUI(page, delivery, colorScheme);
	const standard = page.getByRole("radio", { name: "Standard" });
	await activate(page.getByText("Standard"), hasTouch);
	await expect(standard).toBeChecked();
	await standard.press("ArrowDown");
	await expect(page.getByRole("radio", { name: "Pickup" })).toBeChecked();
});
