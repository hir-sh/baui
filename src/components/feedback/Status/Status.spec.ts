import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Status from "./Status";

test("an empty result reserves no space and accepts polite updates", async ({ colorScheme, page }) => {
	await openUI(page, createElement(Status, { tone: "success" }), colorScheme);
	const result = page.getByRole("status");
	await expect(result).toBeAttached();
	await expect(result).toHaveCSS("height", "0px");
	await result.evaluate((node) => {
		node.textContent = "Orders imported";
	});
	await expect(result).toBeVisible();
	await expect(result).toHaveText("Orders imported");
});
