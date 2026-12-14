import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Meter from "./Meter";

test("a named quota respects the browser's bounds in a narrow column", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h("div", { style: { width: "9rem" } }, h("label", null, "Storage", h(Meter, { min: 0, max: 8, value: 10 }))),
		colorScheme,
	);
	const quota = page.getByLabel("Storage");
	await expect(quota).toHaveJSProperty("value", 8);
	await expect(quota).toHaveCSS("width", "144px");
});
