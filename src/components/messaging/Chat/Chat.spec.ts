import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import ChatComposer from "@/components/messaging/ChatComposer";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";

import Chat from "./Chat";

test("shows the conversation and composer together inside a compact panel", async ({ colorScheme, page }) => {
	const composer = h(
		ChatComposer,
		{ field: { name: "reply" }, label: "Nachricht eingeben" },
		h("button", null, "Senden"),
	);
	const panel = h(
		Chat,
		{ "aria-labelledby": "customer", lang: "de", style: { maxWidth: "21rem" } },
		h("h2", { id: "customer" }, "Kundenservice"),
		h(ChatLog, { "aria-label": "Verlauf" }, h(ChatMessage, { sender: "Noa" }, "Wann kann ich mein Rad abholen?")),
		composer,
	);
	await openUI(page, panel, colorScheme);
	const region = page.getByRole("region", { name: "Kundenservice" });
	await expect(region.getByRole("log")).toContainText("Wann kann ich");
	await checkTarget(region.getByRole("textbox", { name: "Nachricht eingeben" }));
	await checkTarget(region.getByRole("button", { name: "Senden" }));
});

// The fills of a received message, a sent one and what they stand on. Forced colors draw edges in place of fills.
const checkFills = async (page: Page, name: string, surface: string) => {
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const log = page.getByRole("log", { name });
	const looks = await log.locator(".baui-chat-bubble").evaluateAll((bubbles) =>
		bubbles.map((bubble) => {
			const { backgroundColor, borderTopStyle } = getComputedStyle(bubble);
			return { edge: borderTopStyle, fill: backgroundColor };
		}),
	);
	const below = await page.locator(surface).evaluate((element) => getComputedStyle(element).backgroundColor);
	expect(looks.map(({ edge }) => edge)).toEqual(["solid", "solid"]);
	expect(new Set([below, ...looks.map(({ fill }) => fill)]).size).toBeGreaterThanOrEqual(forced ? 1 : 3);
};

test("received and sent messages stand out from the page and from the panel of a chat", async ({
	colorScheme,
	page,
}) => {
	const log = (name: string) =>
		h(
			ChatLog,
			{ "aria-label": name },
			h(ChatMessage, { sender: "Ada" }, "Has it shipped?"),
			h(ChatMessage, { outgoing: true, sender: "You" }, "Yes"),
		);
	await openUI(
		page,
		h("div", null, log("On the page"), h(Chat, { "aria-label": "Order" }, log("In a chat"))),
		colorScheme,
	);
	await expect(page.getByRole("article")).toHaveCount(4);
	await checkFills(page, "On the page", "body");
	await checkFills(page, "In a chat", ".baui-chat");
});
