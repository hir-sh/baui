import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Input from "@/components/forms/Input";
import Textarea from "@/components/forms/Textarea";

import Field from "./Field";

test("report fields have no visible stroke until focused", async ({ colorScheme, page }) => {
	const name = h(Field, { label: "Report", children: (props) => h(Input, props) });
	const notes = h(Field, { label: "Notes", children: (props) => h(Textarea, props) });
	await openUI(page, h("form", null, name, notes), colorScheme);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(page.getByRole("textbox")).toHaveCount(2);
	for (const control of await page.getByRole("textbox").all()) {
		await expect(control).toHaveCSS("border-top-color", forced ? /rgb\(/u : "rgba(0, 0, 0, 0)");
		await expect(control).toHaveCSS("outline-style", "none");
		await page.keyboard.press("Tab");
		await checkFocus(control);
		await expect(control).toHaveCSS("outline-width", "2px");
	}
});

test("shows corrections next to the retained value and describes the focused control", async ({
	colorScheme,
	page,
}) => {
	const recipient = h(Field, {
		label: "Recipient",
		help: "Work address",
		error: "Include the domain",
		children: (control) =>
			h(Input, { ...control, defaultValue: "team", type: "email", name: "to", required: true }),
	});
	await openUI(page, recipient, colorScheme);
	const email = page.getByRole("textbox", { name: "Recipient" });
	await page.keyboard.press("Tab");
	await checkFocus(email);
	await expect(email).toHaveValue("team");
	await expect(email).toHaveAccessibleDescription("Work address Include the domain");
	await expect(email).toHaveAttribute("aria-invalid", "true");
	await expect(page.getByRole("alert")).toBeVisible();
});
