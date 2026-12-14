import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";

import Dashboard from "./Dashboard";

test("pairs panels from the right on wide screens and spans the orders row", async ({ colorScheme, page }) => {
	const panels = h(
		Dashboard,
		null,
		h(Panel, { "aria-label": "Revenue" }, "€310"),
		h(Panel, { "aria-label": "Products" }, "12 sold"),
		h(Panel, { "aria-label": "Orders", fullWidth: true }, "Order 12"),
	);
	await openUI(page, h(Shell, { dir: "rtl" }, panels), colorScheme);
	const region = (name: string) => bounds(page.getByRole("region", { name }));
	const [primary, secondary, evidence] = await Promise.all([region("Revenue"), region("Products"), region("Orders")]);
	const wide = await page.evaluate(() => matchMedia("(min-width: 58rem)").matches);
	expect(primary.top === secondary.top).toBe(wide);
	expect(primary.right).toBeCloseTo(evidence.right, 0);
	expect(secondary.left).toBeCloseTo(evidence.left, 0);
	expect(evidence.top).toBeGreaterThan(secondary.bottom);
});
