import { checkFocus } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChatMessage from "@/components/messaging/ChatMessage";

import ChatLog from "./ChatLog";

test("a long message log scrolls independently by keyboard", async ({ colorScheme, page }) => {
	const messages = Array.from({ length: 26 }, (_, index) =>
		h(ChatMessage, { key: index, sender: "Alex" }, `Update ${String(index + 1)}`),
	);
	await openUI(page, h(ChatLog, { "aria-label": "Activity" }, messages), colorScheme);
	const log = page.getByRole("log", { name: "Activity" });
	await page.keyboard.press("Tab");
	await checkFocus(log);
	await expect(page.getByText("Update 26")).not.toBeInViewport();
	await page.keyboard.press("PageDown");
	await expect.poll(() => log.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
	await expect(log).toBeFocused();
});
