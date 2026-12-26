import { activate } from "@e2e/activateChoice";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Swatch from "./Swatch";

const view = h(
	"fieldset",
	{ style: { display: "flex", gap: 16, border: 0 } },
	h("legend", null, "Wood"),
	h(Swatch, { color: "#d7b98e", defaultChecked: true, label: "Natural oak", name: "wood" }),
	h(Swatch, { color: "#6b4a34", detail: "+ €40", label: "Smoked oak", name: "wood" }),
	h(Swatch, { color: "#ffffff", detail: "Sold out", disabled: true, label: "White ash", name: "wood" }),
	h(Swatch, { color: "#22222a", hideLabel: true, label: "Ink", name: "wood" }),
);

test("presses and arrow keys choose a swatch, with or without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const current of [noScripts, page]) {
		await openUI(current, view, colorScheme);
		const swatch = (name: RegExp) => current.locator("label").filter({ hasText: name });
		const sample = (name: RegExp) => swatch(name).locator(".baui-swatch-sample");
		for (const name of [/Natural/u, /Smoked/u, /Ink/u]) {
			await checkTarget(sample(name));
		}
		await current.getByRole("radio", { name: "Natural oak" }).focus();
		await expect(sample(/Natural/u)).toHaveCSS("outline-style", "solid");
		const plain = await sample(/Smoked/u).evaluate((element) => getComputedStyle(element).boxShadow);
		const chosen = await sample(/Natural/u).evaluate((element) => getComputedStyle(element).boxShadow);
		await activate(swatch(/Smoked/u), hasTouch);
		await expect(sample(/Smoked/u), "Also under the pointer").toHaveCSS("box-shadow", chosen);
		await expect(current.getByRole("radio", { name: /Smoked oak/u })).toBeChecked();
		await current.mouse.move(0, 0);
		await expect(sample(/Smoked/u)).not.toHaveCSS("box-shadow", plain);
		await current.keyboard.press("ArrowRight");
		await expect(current.getByRole("radio", { name: "Ink" }), "Skips a sold out one").toBeChecked();
	}
});
