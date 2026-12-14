import { checkState, expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement } from "react";

import Toast from "./Toast";

test("feedback stays inside the viewport until the message is cleared", async ({ colorScheme, page }) => {
	const text = "The daily report is ready. Find it in your downloads.";
	await openUI(page, createElement(Toast, null, text), colorScheme);
	const toast = page.getByRole("status");
	await expect(toast).toHaveCSS("position", "fixed");
	await expect(toast).toBeInViewport({ ratio: 1 });
	await checkState(page);
	await toast.evaluate((node) => {
		node.replaceChildren();
	});
	await expect(toast).toBeEmpty();
	await expect(toast).toHaveCSS("position", "static");
});
