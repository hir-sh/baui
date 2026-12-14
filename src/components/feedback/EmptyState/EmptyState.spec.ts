import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import EmptyState from "./EmptyState";

test("no results explains the next action and keeps the link in tab order", async ({ colorScheme, page }) => {
	const content = h(
		EmptyState,
		null,
		h("h2", null, "No orders"),
		h("p", null, "Choose a longer date range or remove some filters."),
		h("a", { href: "#filters" }, "Edit filters"),
	);
	await openUI(page, content, colorScheme);
	await expect(page.getByRole("heading", { name: "No orders" })).toBeVisible();
	await page.keyboard.press("Tab");
	await checkFocus(page.getByRole("link", { name: "Edit filters" }));
});
