import { activate } from "@e2e/activateChoice";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Checkbox from "@/components/forms/Checkbox";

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

test("a radio looks like a checkbox, only round", async ({ colorScheme, page }) => {
	const form = [Checkbox, Radio].flatMap((control) => [
		h(control, { defaultChecked: true, key: `${control.name} on`, label: `${control.name} on` }),
		h(control, { key: `${control.name} off`, label: `${control.name} off` }),
	]);
	await openUI(page, h("form", null, form), colorScheme);
	const drawn = (name: string) =>
		page.getByLabel(name).evaluate((node) => {
			const { backgroundColor, borderColor, borderWidth, height, width } = getComputedStyle(node);
			return { backgroundColor, borderColor, borderWidth, height, width };
		});
	for (const state of ["on", "off"]) {
		expect(await drawn(`Radio ${state}`)).toEqual(await drawn(`Checkbox ${state}`));
	}
});
