import { bounds, settle } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Panel from "@/components/layout/Panel";
import ChatComposer from "@/components/messaging/ChatComposer";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";
import InboxLayout from "@/components/messaging/InboxLayout";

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

test("a secondary button has a fill of its own on a draft wherever it stands", async ({ colorScheme, page }) => {
	const change = h(Button, { variant: "secondary" }, "Change");
	const draft = h(ChatMessage, { actions: change, draft: "Waiting for your OK", outgoing: true }, "On its way");
	const log = h(ChatLog, { "aria-label": "Order" }, draft);
	const inbox = h(InboxLayout, { list: null, step: "chat" }, h(Chat, { "aria-label": "Order" }, log));
	for (const place of [log, h(Panel, null, log), h(Panel, { tone: "blue" }, log), inbox]) {
		await openUI(page, place, colorScheme);
		const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
		const parts = page.locator(".baui-chat-content, .baui-chat-actions > button");
		const fills = () =>
			parts.evaluateAll((all) => new Set(all.map((one) => getComputedStyle(one).backgroundColor)).size);
		expect(await fills()).toBeGreaterThanOrEqual(forced ? 1 : 2);
		await page.getByRole("button", { name: "Change" }).hover();
		await settle(page);
		expect(await fills()).toBeGreaterThanOrEqual(forced ? 1 : 2);
	}
});

test("a draft taller than the log opens at its start, and its note stays in view", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import Button from "./src/components/actions/Button";
		import ChatLog from "./src/components/messaging/ChatLog";
		import ChatMessage from "./src/components/messaging/ChatMessage";
		const text = "First, " + "I changed the address on your order. ".repeat(20);
		const draft = { actions: h(Button, null, "Approve"), draft: "Waiting for your OK", key: "draft", outgoing: true };
		const log = { "aria-label": "Order", followLatest: true, latestLabel: "Latest", style: { maxHeight: "14rem" } };
		const show = (more) => render(h(ChatLog, log, h(ChatMessage, { key: "question", sender: "Maya" }, "Can it come later?"), more));
		show();
		requestAnimationFrame(() => show(h(ChatMessage, draft, text)));`,
		colorScheme,
	);
	const [log, note] = [page.getByRole("log"), page.getByText("Waiting for your OK")];
	const approve = page.getByRole("button", { name: "Approve" });
	await expect(note).toBeInViewport({ ratio: 1 });
	const [area, frame] = [await bounds(log), await bounds(page.locator("[data-draft] > .baui-chat-content"))];
	expect(frame.top).toBeGreaterThanOrEqual(area.top);
	expect(frame.top).toBeLessThan(area.top + 40);
	await expect(approve).not.toBeInViewport();
	// The jump to the end stays there, also after the button for it is gone.
	const latest = page.getByRole("button", { name: "Latest" });
	await latest.click();
	await expect(latest).toBeHidden();
	await expect(approve).toBeInViewport({ ratio: 1 });
	expect((await bounds(note)).top).toBeGreaterThanOrEqual(area.top);
	expect((await bounds(note)).bottom).toBeLessThan(area.top + area.height / 2);
});
