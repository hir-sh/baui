import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Text from "./Text";

test("aligns price digits without changing the adjacent label", async ({ colorScheme, page }) => {
	const label = h(Text, { size: "sm", tone: "muted" }, "Order 12");
	const amount = h(Text, { tabular: true }, "€310");
	await openUI(page, h("p", null, label, " ", amount), colorScheme);
	await expect(page.getByText("€310")).toHaveCSS("font-variant-numeric", "tabular-nums");
	await expect(page.getByText("Order 12")).toHaveCSS("font-variant-numeric", "normal");
});
