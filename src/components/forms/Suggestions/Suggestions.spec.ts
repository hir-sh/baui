import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Field from "@/components/forms/Field";

import Suggestions from "./Suggestions";

test("the free text fallback keeps native validation and reset with scripts off", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	const field = h(Field, {
		label: "Email",
		help: "Work or personal",
		children: (props) =>
			h(Suggestions, { ...props, options: [{ value: "store@example.org" }], type: "email", required: true }),
	});
	const form = h("form", null, field, h("button", { type: "reset" }, "Reset"));
	for (const browser of [noScripts, page]) {
		await openUI(browser, form, colorScheme);
		const input = browser.getByLabel("Email");
		await expect(input).toHaveAccessibleDescription("Work or personal");
		await input.fill("user");
		await expect(browser.locator("input:invalid")).toHaveCount(1);
		await input.fill("user@example.net");
		await expect(browser.locator("input:valid")).toHaveCount(1);
		await browser.getByRole("button").click();
		await expect(input).toHaveValue("");
	}
});
