import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Stack from "./Stack";

test("keeps a label and hint closer together than the next group", async ({ colorScheme, page }) => {
	const pair = h(Stack, { gap: "xs" }, h("span", null, "Stock"), h("small", null, "Updated today"));
	await openUI(page, h(Stack, { gap: "lg" }, pair, h("span", null, "Orders")), colorScheme);
	const label = await bounds(page.getByText("Stock"));
	const hint = await bounds(page.getByText("Updated today"));
	const orders = await bounds(page.getByText("Orders"));
	expect(hint.top - label.bottom).toBeCloseTo(4, 0);
	expect(orders.top - hint.bottom).toBeCloseTo(24, 0);
});
