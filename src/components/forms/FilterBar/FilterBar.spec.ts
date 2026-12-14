import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import FilterBar from "./FilterBar";

test("filter controls wrap and reset with the native form", async ({ colorScheme, page }) => {
	const bar = h(
		FilterBar,
		{ "aria-label": "Results", style: { width: "11rem" } },
		h(
			"label",
			null,
			"Order status",
			h("select", { name: "status" }, h("option", null, "Any"), h("option", null, "Late")),
		),
		h("button", { type: "reset" }, "Clear all filters"),
	);
	await openUI(page, h("form", null, bar), colorScheme);
	const status = page.getByRole("combobox", { name: "Order status" });
	await status.focus();
	await status.selectOption("Late");
	await expect(status).toHaveValue("Late");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button")).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(status).toHaveValue("Any");
});
