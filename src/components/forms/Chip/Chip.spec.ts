import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChipGroup from "@/components/forms/ChipGroup";

import Chip from "./Chip";

test("toggles filter chips by pointer and Space and reads the count after the text", async ({
	colorScheme,
	hasTouch,
	page,
}) => {
	const filters = h(
		ChipGroup,
		{ "aria-label": "Show" },
		h(Chip, { children: "Waiting", count: 2, defaultChecked: true, name: "show", value: "waiting" }),
		h(Chip, { children: "Shipped", name: "show", value: "shipped" }),
	);
	await openUI(page, h("form", null, filters), colorScheme);
	const waiting = page.getByRole("checkbox", { name: "Waiting 2" });
	await expect(waiting).toBeChecked();
	const chip = page.locator(".baui-chip").first();
	await checkTarget(chip);
	const fills = await page
		.locator(".baui-chip")
		.evaluateAll((chips) => chips.map((node) => getComputedStyle(node).backgroundColor));
	expect(fills[0]).not.toBe(fills[1]);
	await activate(page.getByRole("checkbox", { name: "Shipped" }), hasTouch);
	await expect(page.getByRole("checkbox", { name: "Shipped" })).toBeChecked();
	await waiting.focus();
	await page.keyboard.press("Space");
	await expect(waiting).not.toBeChecked();
	await page.keyboard.press("Tab");
	await page.keyboard.press("Shift+Tab");
	await expect(waiting).toBeFocused();
	await expect(chip).toHaveCSS("outline-style", "solid");
});
