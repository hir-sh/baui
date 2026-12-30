import { activateFirst } from "@e2e/activate";
import { bounds, inline } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";
import Chat from "@/components/messaging/Chat";
import ChatComposer from "@/components/messaging/ChatComposer";
import ChatHeader from "@/components/messaging/ChatHeader";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";
import Inbox from "@/components/messaging/Inbox";
import InboxStepLink from "@/components/messaging/InboxStepLink";
import InboxThread from "@/components/messaging/InboxThread";
import Navbar from "@/components/navigation/Navbar";
import NavbarLink from "@/components/navigation/NavbarLink";
import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

import InboxLayout from "./InboxLayout";

const support = (props: Partial<ComponentProps<typeof InboxLayout>> = {}, threads = 2) => {
	const list = h(
		Panel,
		{ "aria-labelledby": "conversations-title", id: "conversations" },
		h(Heading, { id: "conversations-title" }, "Conversations"),
		h(
			Inbox,
			{ "aria-label": "Threads" },
			...Array.from({ length: threads }, (_, index) =>
				h(
					InboxThread,
					{ href: "#chat", sender: `Customer ${String(index + 1)}`, unreadLabel: index > 1 ? "Unread" : "" },
					"Hello",
				),
			),
		),
	);
	const details = h(
		Panel,
		{ "aria-labelledby": "customer-title", id: "customer" },
		h(InboxStepLink, { href: "#chat", to: "chat" }, "Conversation"),
		h(Heading, { id: "customer-title" }, "Orders"),
	);
	const messages = Array.from({ length: 30 }, (_, index) =>
		h(ChatMessage, { key: index, sender: "Ada" }, `Message ${String(index + 1)}`),
	);
	const chat = h(
		Chat,
		{ "aria-labelledby": "chat-title", id: "chat" },
		h(
			ChatHeader,
			{
				back: h(InboxStepLink, { "aria-label": "All conversations", href: "#conversations", to: "list" }),
				name: "Ada Lee",
				nameId: "chat-title",
			},
			h(InboxStepLink, { href: "#customer", to: "details" }, "Customer"),
		),
		h(ChatLog, { "aria-label": "Messages", followLatest: true }, messages),
		h(ChatComposer, { field: { name: "reply" }, label: "Reply" }, h("button", { type: "submit" }, "Send")),
	);
	return h(InboxLayout, { details, list, ...props }, chat);
};

const names = { chat: "Ada Lee", details: "Orders", list: "Conversations" };
const part = (page: Page, name: keyof typeof names) => page.getByRole("region", { name: names[name], exact: true });

/** Checks which of the three parts show, in reading order. */
const checkParts = async (page: Page, shown: (keyof typeof names)[]) => {
	for (const name of ["list", "chat", "details"] as const) {
		await expect(part(page, name)).toBeVisible({ visible: shown.includes(name) });
	}
};

test("a phone shows one part at a time and leads back from each, with or without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const browser of [noScripts, page]) {
		await browser.setViewportSize({ width: 390, height: 844 });
		await openUI(browser, support(), colorScheme);
		await browser.bringToFront();
		await checkParts(browser, ["list"]);
		await activateFirst(browser.getByRole("link", { name: /Customer 1/u }), hasTouch);
		await checkParts(browser, ["chat"]);
		await browser.getByRole("link", { name: "Customer", exact: true }).click();
		await checkParts(browser, ["details"]);
		await browser.getByRole("link", { name: "Conversation" }).click();
		await checkParts(browser, ["chat"]);
		await browser.getByRole("link", { name: "All conversations" }).click();
		await checkParts(browser, ["list"]);
		await browser.goBack();
		await checkParts(browser, ["chat"]);
		await expect(browser).toHaveURL(/#chat$/u);
	}
});

test("the step opens a part while the address names none", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	for (const step of ["list", "chat", "details"] as const) {
		await openUI(page, support({ step }), colorScheme);
		await checkParts(page, [step]);
	}
	await page.getByRole("link", { name: "Conversation" }).click();
	await checkParts(page, ["chat"]);
	await page.setViewportSize({ width: 800, height: 900 });
	await openUI(page, support({ step: "details" }), colorScheme);
	await checkParts(page, ["list", "details"]);
	await expect(page.getByRole("link", { name: "Conversation" })).toBeVisible();
});

test("a tablet keeps the list and swaps the rest, a desktop shows all three without the links", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 800, height: 900 });
	await openUI(page, support(), colorScheme);
	await checkParts(page, ["list", "chat"]);
	await expect(page.getByRole("link", { name: "All conversations" })).toBeHidden();
	await page.getByRole("link", { name: "Customer", exact: true }).click();
	await checkParts(page, ["list", "details"]);
	await page.getByRole("link", { name: "Conversation" }).click();
	await checkParts(page, ["list", "chat"]);
	await page.setViewportSize({ width: 1280, height: 900 });
	await checkParts(page, ["list", "chat", "details"]);
	for (const name of ["All conversations", "Customer", "Conversation"]) {
		await expect(page.getByRole("link", { name, exact: true })).toBeHidden();
	}
});

test("the parts stand in reading order, and a long list scrolls beside the conversation", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 900 });
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, support({ dir, height: "36rem" }, 30), colorScheme);
		const [list, chat, details] = await Promise.all([
			bounds(part(page, "list")),
			bounds(part(page, "chat")),
			bounds(part(page, "details")),
		]);
		expect(inline(list, dir).end).toBeLessThan(inline(chat, dir).start);
		expect(inline(chat, dir).end).toBeLessThan(inline(details, dir).start);
		expect(chat.width).toBeGreaterThan(list.width);
		expect(chat.height).toBeCloseTo(576, 0);
		expect(list.height).toBeCloseTo(576, 0);
		// The newest message and the reply field stay in view together.
		await expect(page.getByText("Message 30")).toBeInViewport({ ratio: 1 });
		await expect(page.getByRole("button", { name: "Send" })).toBeInViewport({ ratio: 1 });
		const scrolls = await part(page, "list").evaluate((element) => element.scrollHeight > element.clientHeight);
		expect(scrolls).toBe(true);
	}
	// The hidden words of unread threads scroll with the list and add no room below the page.
	expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
});

test("the open conversation fills the window, so its header and reply field show together", async ({
	colorScheme,
	page,
}) => {
	for (const width of [390, 800, 1280]) {
		await page.setViewportSize({ width, height: 844 });
		await openUI(page, support({ step: "chat" }), colorScheme);
		await page.evaluate(() => {
			location.hash = "chat";
		});
		await expect(page.getByRole("heading", { name: "Ada Lee" })).toBeInViewport({ ratio: 1 });
		await expect(page.getByRole("button", { name: "Send" })).toBeInViewport({ ratio: 1 });
		const chat = await bounds(part(page, "chat"));
		expect(chat.height).toBeLessThan(844);
		expect(chat.height).toBeGreaterThan(740);
	}
});

test("keeps whole words at 200% text on a phone", async ({ colorScheme, page }) => {
	for (const step of ["chat", "details"] as const) {
		await openUI(page, support({ step }), colorScheme);
		await enlarge(page);
		expect(await brokenWords(part(page, step))).toEqual([]);
	}
});

test("the conversation stands on the page and its messages are the tiles", async ({ colorScheme, page }) => {
	await openUI(page, support({ step: "chat" }), colorScheme);
	const chat = page.getByRole("region", { name: "Ada Lee" });
	await expect(chat).toHaveCSS("background-color", /, 0\)$/u);
	const [box, header, reply] = await Promise.all([
		bounds(chat),
		bounds(chat.locator(".baui-chat-header")),
		bounds(chat.locator("form")),
	]);
	// Without a box there is no padding, so all three share both sides.
	for (const { left, right } of [header, reply]) {
		expect(left).toBeCloseTo(box.left, 0);
		expect(right).toBeCloseTo(box.right, 0);
	}
});

test("a Shell with an inbox is as high as the window, with a dock, a sidebar, neither or an open keyboard", async ({
	colorScheme,
	page,
}) => {
	const dock = h(Navbar, { "aria-label": "Shop" }, h(NavbarLink, { href: "#inbox" }, "Inbox"));
	const side = h(
		Sidebar,
		{ "aria-label": "Shop", closeLabel: "Close", menuLabel: "Menu" },
		h(SidebarLink, { href: "#inbox", icon: h("svg") }, "Inbox"),
	);
	const views = [
		{ height: 440, width: 390, end: dock },
		{ height: 700, width: 390, end: dock },
		{ height: 844, width: 800, end: null },
		{ height: 844, width: 1440, end: null },
		{ height: 844, width: 800, end: side },
		{ height: 844, width: 1440, end: side },
	];
	for (const { end, ...size } of views) {
		await page.setViewportSize(size);
		await openUI(
			page,
			h(Shell, { "aria-label": "Desk", role: "group" }, support({ step: "chat" }), end),
			colorScheme,
		);
		// While somebody types above an open keyboard, the dock makes room. Elsewhere this changes nothing.
		await page.getByRole("textbox", { name: "Reply" }).fill("One more line\n".repeat(6));
		const [shell, chat] = [
			await bounds(page.getByRole("group", { name: "Desk" })),
			await bounds(part(page, "chat")),
		];
		expect(shell.height, String(size.width)).toBeCloseTo(size.height, 0);
		expect(chat.height, String(size.width)).toBeGreaterThan(0.8 * size.height);
		expect((await bounds(page.getByRole("button", { name: "Send" }))).bottom).toBeLessThanOrEqual(chat.bottom);
	}
});
