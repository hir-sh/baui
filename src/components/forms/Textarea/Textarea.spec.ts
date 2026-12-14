import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";

import Textarea from "./Textarea";

test("accepts multiline notes and keeps manual vertical resizing available", async ({ colorScheme, page }) => {
	const field = h(Field, { label: "Notes", children: (control) => h(Textarea, { ...control, name: "notes" }) });
	await openUI(page, field, colorScheme);
	const notes = page.getByLabel("Notes");
	await notes.fill("For review\nExport monthly");
	await expect(notes).toHaveValue("For review\nExport monthly");
	await expect(notes).toHaveCSS("resize", "vertical");
});
