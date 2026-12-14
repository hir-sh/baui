import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChatLog from "@/components/messaging/ChatLog";

import ChatMessage from "./ChatMessage";

test("mirrors sent and received messages and wraps long identifiers", async ({ colorScheme, page }) => {
	const id = "X".repeat(160);
	const thread = h(
		ChatLog,
		{ "aria-label": "رسائل", dir: "rtl", lang: "ar" },
		h(ChatMessage, { sender: "نور", meta: "09:15" }, "مرحبا"),
		h(ChatMessage, { sender: "أنا", outgoing: true }, id),
	);
	await openUI(page, thread, colorScheme);
	const messages = page.getByRole("article");
	await expect(messages.first()).toHaveCSS("justify-self", "start");
	await expect(messages.last()).toHaveCSS("justify-self", "end");
	await expect(page.getByText(id)).toHaveCSS("direction", "ltr");
	expect(await page.getByRole("log").evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
});
