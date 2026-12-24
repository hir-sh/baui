import { contrast, states } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";

import Textarea from "./Textarea";

test("accepts multiline notes and keeps manual vertical resizing available", async ({ colorScheme, page }) => {
	const field = h(Field, { label: "Notes", children: (control) => h(Textarea, { ...control, name: "notes" }) });
	await openUI(page, field, colorScheme);
	const notes = page.getByLabel("Notes");
	await notes.fill("For review\nExport monthly");
	await expect(notes).toHaveValue("For review\nExport monthly");
	await expect(notes).toHaveCSS("resize", "vertical");
});

// It has the color of its panel at rest already, so it cannot take that color on focus like other fields.
test("a read-only field shows focus by its ring", async ({ colorScheme, page }) => {
	await page.emulateMedia({ forcedColors: "none", reducedMotion: "reduce" });
	const props = { defaultValue: "December sales", readOnly: true };
	const fields = [
		h(Input, { "aria-label": "Input", key: "input", ...props }),
		h(Textarea, { "aria-label": "Textarea", key: "textarea", ...props }),
	];
	await openUI(page, h("div", null, fields), colorScheme);
	for (const name of ["Input", "Textarea"]) {
		const { both, focused, rest } = await states(page.getByLabel(name, { exact: true }), true);
		expect([rest.ring.style, focused.ring.style, both.ring.style], name).toEqual(["none", "solid", "solid"]);
		expect(contrast(focused.ring.color, focused.fill), name).toBeGreaterThanOrEqual(3);
		expect(Math.min(...focused.inks.map((ink) => contrast(ink, focused.fill))), name).toBeGreaterThanOrEqual(4.5);
	}
});
