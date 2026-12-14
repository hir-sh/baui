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

test("live chat follows replies until the reader scrolls back", async ({ colorScheme, page }) => {
	const messages = Array.from({ length: 28 }, (_, index) => h("p", { key: index }, `Reply ${String(index)}`));
	await openUI(
		page,
		h(ChatLog, { "aria-label": "Messages", followLatest: true, style: { maxHeight: "10rem" } }, messages),
		colorScheme,
	);
	const log = page.getByRole("log");
	const latest = page.getByText("Reply 27");
	await expect(latest).toBeInViewport({ ratio: 1 });
	const append = async (text: string) =>
		latest.evaluate((message, reply) => {
			const next = document.createElement("p");
			next.textContent = reply;
			message.parentElement?.append(next);
		}, text);
	await append("Just in");
	await expect(page.getByText("Just in")).toBeInViewport({ ratio: 1 });
	await log.press("Home");
	const first = page.getByText("Reply 0", { exact: true });
	await expect(first).toBeInViewport();
	await append("More news");
	await expect(first).toBeInViewport();
	await expect(page.getByText("More news")).not.toBeInViewport();
	await expect(log).toBeFocused();
});
