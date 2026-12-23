import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkFocus, checkReducedMotion, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { checkRing, checkScrollFade, tall } from "@e2e/scrollFade";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";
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
	const line = await history
		.getByRole("heading", { name: "Today" })
		.evaluate((element) => getComputedStyle(element, "::before").borderTopWidth);
	expect(line).toBe("1px");
	const load = await bounds(history.getByRole("button", { name: "Load earlier" }));
	expect(load.bottom).toBeLessThan(today.top);
	const typing = history.getByText("Avery is typing");
	expect((await bounds(typing)).top).toBeGreaterThan(
		(await bounds(history.getByText("Yes", { exact: true }))).bottom,
	);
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
		const height = await log.evaluate((element) => element.scrollHeight);
		await log.evaluate((element, up) => {
			element.scrollTop = up ? -200 : 200;
		}, followLatest);
		const [area, box] = await Promise.all([bounds(log), bounds(button)]);
		expect(box.bottom).toBeLessThan(area.bottom);
		expect(box.top).toBeGreaterThan(area.top + area.height / 2);
		expect(box.left + box.width / 2).toBeCloseTo(area.left + area.width / 2, 0);
		// It floats, so the messages keep their place.
		expect(await log.evaluate((element) => element.scrollHeight)).toBe(height);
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
