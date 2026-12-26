import { activate } from "@e2e/activateChoice";
import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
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

test("a picture stands level with the box and the label, and names line up below each other", async ({
	colorScheme,
	page,
}) => {
	const media = (size: string) => h("span", { style: { blockSize: size, inlineSize: size } }, "P");
	const view = h(
		"form",
		{ style: { inlineSize: "18rem" } },
		h(Radio, { description: "Runs out in May", label: "Card", media: media("40px") }),
		h(Radio, { label: "Bill", media: media("32px") }),
	);
	await openUI(page, view, colorScheme);
	const middle = async (locator: Locator) => {
		const { bottom, top } = await bounds(locator);
		return (bottom + top) / 2;
	};
	const pictures = page.locator(".baui-choice-media");
	for (const [index, name] of ["Card", "Bill"].entries()) {
		const line = await middle(page.getByText(name, { exact: true }));
		expect(await middle(page.getByRole("radio", { name }))).toBeCloseTo(line, 0);
		expect(await middle(pictures.nth(index))).toBeCloseTo(line, 0);
	}
	const [card, bill, note] = await Promise.all(
		["Card", "Bill", "Runs out in May"].map((text) => textBounds(page.getByText(text, { exact: true }))),
	);
	expect(card?.left).toBeCloseTo(bill?.left ?? 0, 0);
	expect(note?.left).toBeCloseTo(card?.left ?? 0, 0);
});
