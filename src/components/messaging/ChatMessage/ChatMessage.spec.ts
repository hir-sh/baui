import { bounds, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge, lineCount } from "@e2e/brokenWords";
import { checkReducedMotion } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import ChatLog from "@/components/messaging/ChatLog";

import ChatMessage from "./ChatMessage";

test("mirrors sent and received messages and wraps long identifiers", async ({ colorScheme, page }) => {
	const id = "X".repeat(160);
	const portrait = h("img", { alt: "", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", width: 32, height: 32 });
	const thread = h(
		ChatLog,
		{ "aria-label": "رسائل", dir: "rtl", lang: "ar" },
		h(ChatMessage, { avatar: portrait, sender: "نور", meta: "09:15" }, "مرحبا"),
		h(ChatMessage, { avatar: portrait, sender: "أنا", outgoing: true, status: "تمت القراءة" }, id),
	);
	await openUI(page, thread, colorScheme);
	const messages = page.getByRole("article");
	await expect(messages.first()).toHaveCSS("justify-self", "start");
	await expect(messages.last()).toHaveCSS("justify-self", "end");
	await expect(page.getByText(id)).toHaveCSS("direction", "ltr");
	expect(await page.getByRole("log").evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
	const place = async (index: number) => ({
		avatar: await bounds(messages.nth(index).locator(".baui-chat-avatar")),
		bubble: await bounds(messages.nth(index).locator(".baui-chat-bubble")),
	});
	const received = await place(0);
	const sent = await place(1);
	expect(received.avatar.left).toBeGreaterThanOrEqual(received.bubble.right);
	expect(sent.avatar.right).toBeLessThanOrEqual(sent.bubble.left);
	expect(sent.avatar.top).toBe(sent.bubble.top);
	await expect(page.getByText("تمت القراءة")).toBeVisible();
});

test("puts portraits above the bubbles in a very narrow log so names keep whole words", async ({
	colorScheme,
	page,
}) => {
	const portrait = h("img", { alt: "", src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", width: 32, height: 32 });
	const thread = h(
		ChatLog,
		{ "aria-label": "Order", style: { maxWidth: "11rem" } },
		h(ChatMessage, { avatar: portrait, sender: "Avery Lee" }, "Has my order shipped?"),
		h(ChatMessage, { avatar: portrait, outgoing: true, sender: "You" }, "Yes"),
	);
	await openUI(page, thread, colorScheme);
	const messages = page.getByRole("article");
	for (const index of [0, 1]) {
		const avatar = await bounds(messages.nth(index).locator(".baui-chat-avatar"));
		const bubble = await bounds(messages.nth(index).locator(".baui-chat-bubble"));
		expect(bubble.top).toBeGreaterThan(avatar.bottom);
	}
	const name = page.getByText("Avery Lee");
	const lineHeight = Number.parseFloat(await name.evaluate((element) => getComputedStyle(element).lineHeight));
	expect((await bounds(name)).height).toBeLessThan(1.5 * lineHeight);
	const sent = await bounds(messages.nth(1).locator(".baui-chat-avatar"));
	expect(Math.round(sent.right)).toBe(Math.round((await bounds(page.getByRole("log"))).right));
});

test("marks a failed reply with an edge, an icon and the retry beside it", async ({ colorScheme, page }) => {
	const failed = h(
		ChatMessage,
		{
			actions: h("button", { type: "button" }, "Retry"),
			error: "Not sent",
			outgoing: true,
			sender: "You",
		},
		"Running late",
	);
	await openUI(page, h(ChatLog, { "aria-label": "Chat" }, failed), colorScheme);
	const bubble = page.locator(".baui-chat-bubble");
	const red = await page.getByText("Not sent").evaluate((element) => getComputedStyle(element).color);
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	await expect(bubble).toHaveCSS("border-top-color", forced ? /rgb/u : red);
	await expect(bubble).toHaveCSS("border-top-width", "1px");
	const icon = await page
		.getByText("Not sent")
		.evaluate((element) => getComputedStyle(element, "::before").maskImage);
	expect(icon).toContain("svg");
	await expect(page.getByRole("button", { name: "Retry" })).toBeVisible();
});

test("a streaming reply shows a caret that stops with reduced motion", async ({ colorScheme, page }) => {
	await page.emulateMedia({ reducedMotion: "reduce" });
	const streaming = h(ChatMessage, { "aria-busy": true, sender: "Assistant" }, "Your order left");
	await openUI(page, h(ChatLog, { "aria-label": "Chat" }, streaming), colorScheme);
	const message = page.getByRole("article");
	await expect(message).toHaveAttribute("aria-busy", "true");
	const caret = await page
		.getByText("Your order left")
		.evaluate((element) => getComputedStyle(element, "::after").content);
	expect(caret).toBe('""');
	await checkReducedMotion(message);
});

test("a failed message and its explanation keep whole words at 200% text", async ({ colorScheme, page }) => {
	const message = h(
		ChatMessage,
		{ error: "Not sent. Check your connection.", outgoing: true, sender: "You" },
		"Address?",
	);
	await openUI(page, h(ChatLog, { "aria-label": "Order", style: { maxInlineSize: "5.5rem" } }, message), colorScheme);
	await enlarge(page, 320);
	expect(await brokenWords(page.getByRole("article"))).toEqual([]);
});

test("a time in a very narrow bubble stays whole at 200% text", async ({ colorScheme, page }) => {
	const message = h(ChatMessage, { meta: h("time", null, "18:40"), sender: "Noor" }, "Hi");
	await openUI(page, h(ChatLog, { "aria-label": "Order", style: { maxInlineSize: "3rem" } }, message), colorScheme);
	await enlarge(page, 320);
	const time = page.getByText("18:40");
	expect(await lineCount(time)).toBe(1);
	const words = await time.evaluate((element) => {
		const range = document.createRange();
		range.selectNodeContents(element);
		return range.getBoundingClientRect().right;
	});
	expect(words).toBeLessThanOrEqual((await bounds(page.locator(".baui-chat-bubble"))).right);
});

test("frames a held draft with its note, text and actions in one dashed edge at the end", async ({
	colorScheme,
	page,
}) => {
	const log = h(
		ChatLog,
		{ "aria-label": "Draft", style: { maxWidth: "36rem" } },
		h(ChatMessage, { meta: "08:10", sender: "Ada" }, "Can it still go to my office?"),
		h(
			ChatMessage,
			{
				actions: h("button", { type: "button" }, "Send"),
				draft: "Suggested reply, waiting for your OK",
				outgoing: true,
			},
			"Yes, I changed the address on your order.",
		),
	);
	await openUI(page, log, colorScheme);
	const draft = page.getByRole("article").filter({ hasText: "waiting" });
	const frame = draft.locator(".baui-chat-content");
	await expect(frame).toHaveCSS("border-top-style", "dashed");
	const [box, note, text, send, received, held] = await Promise.all([
		bounds(frame),
		bounds(page.getByText("Suggested reply", { exact: false })),
		bounds(page.getByText("Yes, I changed")),
		bounds(page.getByRole("button", { name: "Send" })),
		bounds(page.getByRole("article").first()),
		bounds(draft),
	]);
	for (const part of [note, text, send]) {
		expect(part.left).toBeGreaterThan(box.left);
		expect(part.right).toBeLessThan(box.right);
		expect(part.bottom).toBeLessThan(box.bottom);
	}
	expect(note.bottom).toBeLessThanOrEqual(text.top);
	expect(send.top).toBeGreaterThanOrEqual(text.bottom);
	expect(send.left).toBeCloseTo(text.left, 0);
	expect(held.right).toBeGreaterThan(received.right);
});

test("the note of a draft taller than the log covers the text that scrolls under it", async ({ colorScheme, page }) => {
	const text = Array.from({ length: 30 }, (_, index) => h("p", { key: index }, `Line ${String(index + 1)}`));
	const draft = h(ChatMessage, { draft: "Suggested reply", outgoing: true }, text);
	await openUI(page, h(ChatLog, { "aria-label": "Order", style: { maxHeight: "16rem" } }, draft), colorScheme);
	const [log, note] = [page.getByRole("log"), page.getByText("Suggested reply")];
	const start = await bounds(note);
	expect(start.top).toBeGreaterThan((await bounds(page.locator(".baui-chat-content"))).top);
	await log.evaluate((element) => {
		element.scrollTop = 300;
	});
	const [area, held] = [await bounds(log), await bounds(note)];
	expect(Math.abs(held.top - area.top)).toBeLessThanOrEqual(0.5);
	expect(held.bottom - area.top).toBeGreaterThan(24);
	await expect(note).toBeInViewport({ ratio: 1 });
});

test("a draft that could not be sent has an edge in the color of its error", async ({ colorScheme, page }) => {
	const draft = h(ChatMessage, { draft: "Suggested reply", error: "Not sent", outgoing: true }, "On its way");
	await openUI(page, h(ChatLog, { "aria-label": "Order" }, draft), colorScheme);
	const red = await page.getByText("Not sent").evaluate((element) => getComputedStyle(element).color);
	const frame = page.locator(".baui-chat-content");
	await expect(frame).toHaveCSS("border-top-style", "dashed");
	await expect(frame).toHaveCSS("border-top-color", red);
});

test("a system note has no frame, also in forced colors", async ({ colorScheme, page }) => {
	const note = h(ChatMessage, { system: true }, "Avery joined");
	await openUI(page, h(ChatLog, { "aria-label": "Order" }, note), colorScheme);
	await expect(page.locator(".baui-chat-bubble")).toHaveCSS("border-top-width", "0px");
});

test("the time ends the last line, and stands beside the words of a centered note", async ({ colorScheme, page }) => {
	for (const dir of ["ltr", "rtl"]) {
		const log = h(
			ChatLog,
			{ "aria-label": "Order", dir, style: { maxWidth: "20rem" } },
			h(ChatMessage, { meta: "10:15", sender: "Avery" }, "Hello"),
			h(ChatMessage, { meta: "10:20", system: true }, "Avery joined"),
		);
		await openUI(page, log, colorScheme);
		const [text, time, words, joined, area] = await Promise.all([
			textBounds(page.getByText("Hello")),
			bounds(page.getByText("10:15")),
			textBounds(page.getByText("Avery joined")),
			bounds(page.getByText("10:20")),
			bounds(page.getByRole("log")),
		]);
		for (const [left, right] of [
			[text, time],
			[words, joined],
		] as const) {
			expect(right.top).toBeLessThan(left.bottom);
			expect(right.bottom).toBeGreaterThan(left.top);
		}
		const start = Math.min(words.left, joined.left);
		const end = Math.max(words.right, joined.right);
		expect((start + end) / 2).toBeCloseTo((area.left + area.right) / 2, 0);
	}
});

test("the edge and the note of a draft share one tone", async ({ colorScheme, page }) => {
	const draft = h(ChatMessage, { draft: "Waiting for your OK", outgoing: true }, "On its way");
	await openUI(page, h(ChatLog, { "aria-label": "Order" }, draft), colorScheme);
	const token = (name: string) =>
		page.locator(".baui-chat-content").evaluate((element, property) => {
			const probe = element.appendChild(document.createElement("i"));
			probe.style.color = `var(${property})`;
			const { color } = getComputedStyle(probe);
			probe.remove();
			return color;
		}, name);
	await expect(page.locator(".baui-chat-content")).toHaveAttribute("data-tone", "warning");
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const solid = await token("--baui-tone-solid");
	await expect(page.locator(".baui-chat-content")).toHaveCSS("border-top-color", forced ? /rgb/u : solid);
	await expect(page.getByText("Waiting for your OK")).toHaveCSS("color", await token("--baui-tone-ink"));
});
