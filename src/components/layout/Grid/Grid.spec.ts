import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Grid from "./Grid";

test("fits one automatic column or two equal fixed columns in a narrow container", async ({ colorScheme, page }) => {
	const automatic = h(Grid, null, h("span", null, "Sales"), h("span", null, "Returns"));
	const fixed = h(Grid, { columns: 2 }, h("span", null, "Open"), h("span", null, "Closed"));
	await openUI(page, h("div", { style: { maxWidth: "20rem" } }, automatic, fixed), colorScheme);
	const tile = (label: string) => bounds(page.getByText(label));
	const [sales, returns, open, closed] = await Promise.all([
		tile("Sales"),
		tile("Returns"),
		tile("Open"),
		tile("Closed"),
	]);
	expect(returns.top).toBeGreaterThan(sales.bottom);
	expect(open.top).toBe(closed.top);
	expect(open.width).toBeCloseTo(closed.width, 0);
	expect(closed.left).toBeGreaterThan(open.right);
});
