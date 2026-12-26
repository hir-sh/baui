import { checkFocus, checkTarget } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import PasswordField from "./PasswordField";

test("the button shows the text and keeps it, with rules below", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import PasswordField from "./src/components/inputs/PasswordField";
		render(h(PasswordField, { "aria-label": "Password", showLabel: "Show password", metLabel: "done",
			rules: [{ label: "At least 8 characters", test: (text) => text.length >= 8 }] }));`,
		colorScheme,
	);
	const field = page.getByLabel("Password", { exact: true });
	const show = page.getByRole("button", { name: "Show password" });
	await checkTarget(show);
	await field.fill("green");
	await expect(page.getByRole("listitem")).toHaveText("At least 8 characters");
	await field.fill("green window");
	await expect(page.getByRole("listitem")).toHaveText("At least 8 characters done");
	await show.press("Enter");
	await expect(field).toHaveAttribute("type", "text");
	await expect(field).toHaveValue("green window");
	await checkFocus(show);
});

test("the field stays a plain password without scripts", async ({ colorScheme, noScripts, page }) => {
	for (const current of [page, noScripts]) {
		await openUI(current, h(PasswordField, { "aria-label": "Password", showLabel: "Show password" }), colorScheme);
	}
	await expect(noScripts.locator("button")).toBeHidden();
	await expect(noScripts.locator("input")).toHaveAttribute("type", "password");
	await checkState(page);
});
