import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Shell from "./Shell";

test("centers the capped page with equal gutters on wide screens", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1800, height: 900 });
	await openUI(page, h(Shell, { id: "store" }, h("p", null, "Overview")), colorScheme);
	const shell = await bounds(page.locator("#store"));
	const content = await bounds(page.getByText("Overview"));
	expect(shell.width).toBe(96 * 16);
	expect(shell.left).toBeCloseTo(1800 - shell.right, 0);
	expect(content.left).toBeGreaterThan(shell.left);
	expect(content.left - shell.left).toBeCloseTo(shell.right - content.right, 0);
});
