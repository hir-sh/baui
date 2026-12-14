import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Button from "./Button";

test("keyboard reset restores the original field value with or without scripts", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const form = h(
		"form",
		{ lang: "de" },
		h("input", { "aria-label": "Ort", defaultValue: "Bonn" }),
		h(Button, { hidden: true, type: "submit" }, "Absenden"),
		h(Button, { disabled: true }, "Speichern"),
		h(Button, { type: "reset", variant: "secondary" }, "Ursprüngliche Einstellungen wiederherstellen"),
	);
	for (const browserPage of [page, noScripts]) {
		await openUI(browserPage, form, colorScheme);
		await expect(browserPage.getByText("Absenden")).toBeHidden();
		const city = browserPage.getByRole("textbox", { name: "Ort" });
		await city.fill("Köln");
		await browserPage.keyboard.press("Tab");
		await checkFocus(browserPage.getByRole("button", { name: /wiederherstellen/u }));
		await browserPage.keyboard.press("Space");
		await expect(city).toHaveValue("Bonn");
	}
});
