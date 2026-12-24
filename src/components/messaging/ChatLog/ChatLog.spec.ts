import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkReducedMotion, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { checkRing, checkScrollFade, tall } from "@e2e/scrollFade";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";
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

test("what a long log hides for the eye adds no room below the page", async ({ colorScheme, page }) => {
	const messages = Array.from({ length: 60 }, (_, index) =>
		h(ChatMessage, { key: index, meta: "10:15", sender: "Alex" }, `Update ${String(index + 1)}`),
	);
	await openUI(page, h(ChatLog, { "aria-label": "Activity", style: { maxHeight: "10rem" } }, messages), colorScheme);
	expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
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

test("dates divide the history and typing activity follows the newest reply", async ({ colorScheme, page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const log = h(
		ChatLog,
		{ "aria-label": "Order", earlier: h("button", { type: "button" }, "Load earlier"), typing: "Avery is typing" },
		h("h2", null, "Yesterday"),
		h(ChatMessage, { sender: "Avery" }, "Has it shipped?"),
		h("h2", null, "Today"),
		h(ChatMessage, { sender: "You", outgoing: true }, "Yes"),
	);
	await openUI(page, log, colorScheme);
	const history = page.getByRole("log", { name: "Order" });
	await expect(history.getByRole("heading", { name: "Yesterday" })).toHaveCSS("text-align", "center");
	const today = await bounds(history.getByRole("heading", { name: "Today" }));
	const [before, after] = await Promise.all([
		bounds(history.getByText("Has it shipped?")),
		bounds(history.getByText("Yes", { exact: true })),
	]);
	// A day stands clear of the messages on both sides.
	expect(today.top - before.bottom).toBeGreaterThan(16);
	expect(after.top - today.bottom).toBeGreaterThan(16);
	const load = await bounds(history.getByRole("button", { name: "Load earlier" }));
	expect(load.bottom).toBeLessThan(today.top);
	const typing = history.getByText("Avery is typing");
	expect((await bounds(typing)).top).toBeGreaterThan(after.bottom);
	await checkReducedMotion(typing);
});

test("the log fades its messages at an edge only while more wait behind it", async ({ colorScheme, page }) => {
	for (const followLatest of [true, false]) {
		await openUI(
			page,
			h(
				ChatLog,
				{ "aria-label": "Order", followLatest, style: { maxHeight: "16rem" } },
				h("div", { "data-testid": "messages", style: tall }),
			),
			colorScheme,
		);
		const log = page.getByRole("log");
		await checkScrollFade(log);
		// The focused log shows its whole ring instead, and the messages stay where they are.
		await log.evaluate((element) => {
			element.scrollTop /= 2;
		});
		const before = await bounds(page.getByTestId("messages"));
		await page.keyboard.press("Tab");
		await checkRing(log);
		expect(await bounds(page.getByTestId("messages"))).toEqual(before);
	}
});

test("the day and the typing note keep whole words at 200% text", async ({ colorScheme, page }) => {
	const log = h(ChatLog, { "aria-label": "Order", typing: "Avery is typing" }, h("h2", null, "Yesterday"));
	await openUI(page, h(Panel, null, log), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.getByRole("log"))).toEqual([]);
});

const longLog = (props: string) => `import { ChatLog } from "./src";
	const messages = Array.from({ length: 28 }, (_, index) => h("p", { key: index }, "Reply " + index));
	const props = { "aria-label": "Order", latestLabel: "Latest messages", ${props} };
	render(h(ChatLog, props, messages));`;

test("a button over the messages leads back to the newest one", async ({ colorScheme, page }) => {
	for (const followLatest of [true, false]) {
		await mountUI(
			page,
			longLog(`followLatest: ${String(followLatest)}, style: { maxHeight: "16rem" }`),
			colorScheme,
		);
		const log = page.getByRole("log");
		const button = page.getByRole("button", { name: "Latest messages" });
		await expect(button).toHaveCount(0);
		const messages = log.locator(".baui-chat-history");
		const { height } = await bounds(messages);
		await log.evaluate((element, up) => {
			element.scrollTop = up ? -200 : 200;
		}, followLatest);
		const [area, box] = await Promise.all([bounds(log), bounds(button)]);
		expect(box.bottom).toBeLessThan(area.bottom);
		expect(box.top).toBeGreaterThan(area.top + area.height / 2);
		expect(box.left + box.width / 2).toBeCloseTo(area.left + area.width / 2, 0);
		// It floats, so the messages keep their place.
		expect((await bounds(messages)).height).toBeCloseTo(height, 1);
		await checkTarget(button);
		// In dark mode it has the fill of a message, so a line keeps the two apart.
		await expect(button).toHaveCSS("border-top-width", "1px");
		await button.click();
		await expect(page.getByText("Reply 27")).toBeInViewport({ ratio: 1 });
		await expect(button).toHaveCount(0);
		await expect(log).toBeFocused();
	}
});

test("the button shows only its arrow in a very narrow log and keeps its name", async ({ colorScheme, page }) => {
	await mountUI(page, longLog('style: { maxHeight: "16rem", maxWidth: "12rem" }'), colorScheme);
	await page.getByRole("log").evaluate((element) => {
		element.scrollTop = 200;
	});
	const button = page.getByRole("button", { name: "Latest messages" });
	await checkTarget(button);
	const { height, width } = await bounds(button);
	expect(width).toBeCloseTo(height, 0);
	await expect(button.locator(".baui-chevron")).toBeInViewport({ ratio: 1 });
});

const group = (dir: string) => `import { Avatar, ChatLog, ChatMessage } from "./src";
	const avatar = h(Avatar, { alt: "", name: "Avery Lee" });
	const from = { avatar, sender: "Avery" };
	const own = { outgoing: true, sender: "You", status: "Read" };
	render(h("div", { dir: "${dir}" }, h(ChatLog, { "aria-label": "Order", typing: "Avery is typing" },
		h(ChatMessage, { ...from, meta: "10:15" }, "Hello"),
		h(ChatMessage, { ...from, meta: "10:15" }, "Has it shipped?"),
		h(ChatMessage, { ...own, meta: "10:17" }, "Yes"),
		h(ChatMessage, { ...own, meta: "10:18" }, "It arrives on Friday"),
		h(ChatMessage, { ...from, meta: "10:20" }, "Thanks"))));`;

test("messages of one person in a row stand together under one name, in either direction", async ({
	colorScheme,
	page,
}) => {
	for (const dir of ["ltr", "rtl"]) {
		await mountUI(page, group(dir), colorScheme);
		const messages = page.getByRole("article");
		const bubbles = page.locator(".baui-chat-bubble");
		const boxes = await Promise.all([0, 1, 2, 3, 4].map((index) => bounds(bubbles.nth(index))));
		const gap = (index: number) => (boxes[index + 1]?.top ?? 0) - (boxes[index]?.bottom ?? 0);
		expect(gap(0)).toBeCloseTo(4, 0);
		expect(gap(2)).toBeCloseTo(4, 0);
		expect(gap(1)).toBeGreaterThanOrEqual(16);
		// Only the first of them shows the portrait and the name, only the last the time and the state.
		await expect(messages.nth(0).locator(".baui-chat-avatar")).toBeVisible();
		await expect(messages.nth(1).locator(".baui-chat-avatar")).toBeHidden();
		const shown = async (index: number, text: string) =>
			(await bounds(messages.nth(index).getByText(text, { exact: true }).locator(".."))).width > 1;
		expect(await Promise.all([shown(0, "Avery"), shown(1, "Avery"), shown(4, "Avery")])).toEqual([
			true,
			false,
			true,
		]);
		// Everything stays readable for screen readers.
		await expect(messages.nth(1)).toMatchAriaSnapshot("- article: Avery Has it shipped? 10:15");
		await expect(messages.nth(2)).toContainText("Read");
		// The typing note starts where the received messages start.
		const typing = await bounds(page.getByText("Avery is typing"));
		const received = boxes[1] ?? typing;
		expect(inline(typing, dir).start).toBeCloseTo(inline(received, dir).start, 0);
	}
});

test("without scripts every message keeps its name, time and state", async ({ colorScheme, noScripts, page }) => {
	const mine = { outgoing: true, sender: "You", status: "Read" };
	const avatar = h(Avatar, { alt: "", name: "Avery Lee" });
	const log = h(
		ChatLog,
		{ "aria-label": "Order" },
		h(ChatMessage, { ...mine, avatar, meta: "10:17" }, "Yes"),
		h(ChatMessage, { ...mine, avatar, meta: "10:17" }, "On Friday"),
	);
	for (const browser of [noScripts, page]) {
		await openUI(browser, log, colorScheme);
		for (const text of ["You", "10:17", "Read"]) {
			await expect(browser.getByText(text, { exact: true })).toHaveCount(2);
			for (const index of [0, 1]) {
				expect((await bounds(browser.getByText(text, { exact: true }).nth(index))).width).toBeGreaterThan(1);
			}
		}
	}
});

test("the note of a draft taller than the log stays in view above its text", async ({ colorScheme, page }) => {
	const draft = h(
		ChatMessage,
		{ actions: h("button", { type: "button" }, "Approve"), draft: "Waiting for your OK", outgoing: true },
		"I changed the address on your order. ".repeat(20),
	);
	const log = h(ChatLog, { "aria-label": "Order", followLatest: true, style: { maxHeight: "14rem" } }, draft);
	await openUI(page, log, colorScheme);
	await expect(page.getByRole("button", { name: "Approve" })).toBeInViewport({ ratio: 1 });
	const [area, note] = await Promise.all([bounds(page.getByRole("log")), bounds(page.getByText("Waiting for"))]);
	expect(note.top).toBeGreaterThanOrEqual(area.top);
	expect(note.bottom).toBeLessThan(area.top + area.height / 2);
});
