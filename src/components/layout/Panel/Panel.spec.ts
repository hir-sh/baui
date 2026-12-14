import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "./Panel";

test("keeps an even inset around panel content in both themes", async ({ colorScheme, page }) => {
	const orders = h(Panel, { "aria-label": "Orders" }, h("p", null, "No pending orders"));
	await openUI(page, orders, colorScheme);
	const panel = await bounds(page.getByRole("region", { name: "Orders" }));
	const message = await bounds(page.getByText("No pending orders"));
	const inset = message.left - panel.left;
	expect(inset).toBeGreaterThanOrEqual(20);
	expect(panel.right - message.right).toBeCloseTo(inset, 0);
	expect(message.top - panel.top).toBeCloseTo(inset, 0);
	expect(panel.bottom - message.bottom).toBeCloseTo(inset, 0);
});
