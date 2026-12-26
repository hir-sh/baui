import { bounds } from "@e2e/bounds";
import { contrast, states } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";
import Input from "@/components/forms/Input";
import Select from "@/components/forms/Select";
import Panel from "@/components/layout/Panel";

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

test("fields on a tinted card are filled like a plain card, and gray on a plain one", async ({ colorScheme, page }) => {
	const fields = (name: string) => [
		h(Input, { key: "input", "aria-label": `${name} city` }),
		h(Textarea, { key: "area", "aria-label": `${name} note` }),
		h(Field, {
			key: "size",
			label: `${name} size`,
			children: (control) => h(Select, control, h("option", null, "Small")),
		}),
	];
	// Forced colors replace every fill.
	await page.emulateMedia({ forcedColors: "none" });
	await openUI(
		page,
		h(
			"div",
			null,
			h(Panel, { "aria-label": "Plain" }, fields("Plain")),
			h(Panel, { "aria-label": "Sand", tone: "sand" }, fields("Sand")),
		),
		colorScheme,
	);
	const fill = async (name: string) =>
		page.getByLabel(name, { exact: true }).evaluate((element) => getComputedStyle(element).backgroundColor);
	const panel = await fill("Plain");
	for (const field of ["city", "note", "size"]) {
		expect(await fill(`Sand ${field}`)).toBe(panel);
		expect(await fill(`Plain ${field}`)).not.toBe(panel);
	}
});

test("the count follows the typing at the end below the field", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Textarea from "./src/components/forms/Textarea";
		render(h(Textarea, { "aria-label": "Notes", countLabel: (length, max) => length + " of " + max, maxLength: 20 }));`,
		colorScheme,
	);
	const notes = page.getByRole("textbox", { name: "Notes" });
	await notes.fill("Ring twice");
	const count = page.getByText("10 of 20");
	const [field, note] = [await bounds(notes), await bounds(count)];
	expect(note.top).toBeGreaterThanOrEqual(field.bottom);
	expect(note.right).toBeCloseTo(field.right, 0);
});
