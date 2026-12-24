import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Badge from "@/components/data/Badge";
import Checkbox from "@/components/forms/Checkbox";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import Panel from "@/components/layout/Panel";
import Avatar from "@/components/media/Avatar";
import Inbox from "@/components/messaging/Inbox";

import InboxThread from "./InboxThread";

test("opens the thread with touch or Enter in RTL without scripts", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	const row = h(InboxThread, { href: "#thread", sender: "نور", meta: "11:30" }, "موعد التسليم");
	for (const browser of [noScripts, page]) {
		await openUI(browser, h(Inbox, { dir: "rtl", lang: "ar" }, row), colorScheme);
		await browser.bringToFront();
		const link = browser.getByRole("link", { name: /نور/u });
		await expect(link).toHaveCSS("direction", "rtl");
		await activateFirst(link, hasTouch);
		await expect(browser).toHaveURL(/#thread$/u);
	}
});

test("the avatar moves above, so names and times stay whole at 200% text", async ({ colorScheme, page }) => {
	const avatar = h(Avatar, { alt: "", name: "Kofi Mensah" });
	const row = h(InboxThread, { avatar, href: "#thread", meta: "14:22", sender: "Kofi Mensah" }, "Thanks");
	await openUI(page, h(Panel, null, h(Inbox, null, row)), colorScheme);
	await enlarge(page, 320);
	const link = page.getByRole("link", { name: /Kofi/u });
	expect(await brokenWords(link)).toEqual([]);
	const [portrait, name] = await Promise.all([bounds(link.locator(".baui-avatar")), bounds(link.locator("bdi"))]);
	expect(name.top).toBeGreaterThanOrEqual(portrait.bottom);
});

// A fill marks the open row. Forced colors would paint it as the canvas, so there a bar does.
const checkOpen = async (row: Locator, other: Locator) => {
	const forced = await row.page().evaluate(() => matchMedia("(forced-colors: active)").matches);
	const fill = (element: Element) => getComputedStyle(element).backgroundColor;
	const bar = await row.evaluate((element) => {
		const { backgroundColor, content, width } = getComputedStyle(element, "::before");
		return { canvas: getComputedStyle(document.body).backgroundColor, content, fill: backgroundColor, width };
	});
	if (forced) {
		expect(bar.width).toBe("3px");
		expect(bar.fill).not.toBe(bar.canvas);
	} else {
		expect(bar.content).toBe("none");
		expect(await row.evaluate(fill)).not.toBe(await other.evaluate(fill));
	}
};

test("aligns times across read and unread threads and marks the open one with a fill or a system color", async ({
	colorScheme,
	page,
}) => {
	const inbox = h(
		Inbox,
		{ "aria-label": "Support", style: { maxWidth: "22rem" } },
		h(InboxThread, { href: "#a", meta: "10:15", sender: "Ada", count: 12, countLabel: "12 unread" }, "Hi"),
		h(InboxThread, { href: "#b", meta: "09:40", sender: "Ben", unreadLabel: "Unread" }, "Hello"),
		h(InboxThread, { "aria-current": "page", href: "#c", meta: "09:12", sender: "Cleo" }, "Thanks"),
	);
	await openUI(page, inbox, colorScheme);
	const ends = await Promise.all(
		["10:15", "09:40", "09:12"].map(async (time) => (await bounds(page.getByText(time))).right),
	);
	expect(new Set(ends.map(Math.round)).size).toBe(1);
	const count = await bounds(page.locator(".baui-thread-count"));
	const dot = await bounds(page.locator(".baui-thread-unread"));
	expect(count.right).toBeCloseTo(dot.right, 0);
	expect(dot.width).toBe(dot.height);
	const current = page.getByRole("link", { name: /Cleo/u });
	await expect(current).toHaveAttribute("aria-current", "page");
	const row = page.getByRole("listitem").filter({ has: current });
	await checkOpen(row, page.getByRole("listitem").first());
	// The row keeps its fill under the pointer, because the link on it stays clear.
	await current.hover();
	await expect(current).toHaveCSS("background-color", /, 0\)$/u);
	await expect(current.getByText("Cleo")).toHaveCSS("font-weight", "620");
});

test("avatars and checkboxes stay beside the name and preview, with or without a status", async ({
	colorScheme,
	page,
}) => {
	const row = (sender: string, status: boolean) =>
		h(
			InboxThread,
			{
				avatar: h(Avatar, { alt: "", name: sender }),
				href: `#${sender}`,
				selection: h(Checkbox, { label: h(VisuallyHidden, null, `Select ${sender}`) }),
				sender,
				status: status && h(Badge, { tone: "warning" }, "Waiting"),
			},
			"Hello",
		);
	const inbox = h(
		Inbox,
		{ "aria-label": "Support", style: { maxWidth: "22rem" } },
		row("Ada", true),
		row("Ben", false),
	);
	await openUI(page, inbox, colorScheme);
	for (const sender of ["Ada", "Ben"]) {
		const link = page.getByRole("link", { name: new RegExp(sender, "u") });
		const [avatar, box, name, preview] = await Promise.all([
			bounds(link.locator(".baui-avatar")),
			bounds(page.getByRole("checkbox", { name: `Select ${sender}` })),
			bounds(link.getByText(sender, { exact: true })),
			bounds(link.getByText("Hello")),
		]);
		const middle = (name.top + preview.bottom) / 2;
		expect(Math.abs(avatar.top + avatar.height / 2 - middle)).toBeLessThanOrEqual(1.5);
		expect(Math.abs(box.top + box.height / 2 - middle)).toBeLessThanOrEqual(1.5);
	}
});

test("shows two lines of preview when the list is very narrow", async ({ colorScheme, page }) => {
	const preview = "Can I swap the size before it ships to my new address next week?";
	const inbox = (label: string, width: string) =>
		h(
			Inbox,
			{ "aria-label": label, style: { maxWidth: width } },
			h(InboxThread, { href: "#a", meta: "09:40", sender: "Noah Kim" }, preview),
		);
	await openUI(page, h("div", null, inbox("Narrow", "12rem"), inbox("Roomy", "17rem")), colorScheme);
	const lines = async (label: string) => {
		const text = page.getByRole("list", { name: label }).getByText(preview);
		const lineHeight = Number.parseFloat(await text.evaluate((element) => getComputedStyle(element).lineHeight));
		return Math.round((await bounds(text)).height / lineHeight);
	};
	expect(await lines("Narrow")).toBe(2);
	expect(await lines("Roomy")).toBe(1);
});

test("puts the status on its own line under the preview, starting where the preview starts", async ({
	colorScheme,
	page,
}) => {
	const row = (dir: "ltr" | "rtl", sender: string) =>
		h(
			Inbox,
			{ "aria-label": sender, dir, style: { maxWidth: "22rem" } },
			h(
				InboxThread,
				{ href: "#a", meta: "10:15", sender, status: h(Badge, { tone: "warning" }, `${sender} waits`) },
				`${sender} asked about sizes`,
			),
		);
	await openUI(page, h("div", null, row("ltr", "Ada"), row("rtl", "Noor")), colorScheme);
	for (const [sender, side] of [
		["Ada", "left"],
		["Noor", "right"],
	] as const) {
		const preview = await bounds(page.getByText(`${sender} asked about sizes`));
		const status = await bounds(page.getByText(`${sender} waits`));
		expect(status.top).toBeGreaterThan(preview.bottom);
		expect(status[side]).toBeCloseTo(preview[side], 0);
	}
});

test("only selected threads are filled, their checkbox included", async ({ colorScheme, page }) => {
	const row = (sender: string, defaultChecked: boolean, current = false) => {
		const selection = h(Checkbox, { defaultChecked, label: h(VisuallyHidden, null, `Select ${sender}`) });
		const status = h(Badge, null, `${sender} is done`);
		return h(InboxThread, { "aria-current": current, href: `#${sender}`, selection, sender, status }, "Hello");
	};
	const rows = [row("Ada", true), row("Ben", false), row("Kim", false, true)];
	await openUI(page, h(Inbox, { "aria-label": "Support" }, ...rows), colorScheme);
	// Forced colors remove the fill of a badge and outline it.
	const fill = (element: Element) => {
		const { backgroundColor, borderTopWidth } = getComputedStyle(element);
		return `${backgroundColor} ${borderTopWidth}`;
	};
	const items = page.getByRole("listitem");
	const [ada, ben, open] = await Promise.all([0, 1, 2].map((index) => items.nth(index).evaluate(fill)));
	expect(ada).not.toBe(ben);
	expect(open).toBe(ben);
	// The pill of a neutral status still shows on the filled row.
	expect(await page.getByText("Ada is done").evaluate(fill)).not.toBe(ada);
	const [box, link] = await Promise.all([
		bounds(page.getByRole("checkbox", { name: "Select Ada" })),
		bounds(page.getByRole("link", { name: /Ada/u })),
	]);
	expect(box.right).toBeLessThanOrEqual(link.left);
	// As far from the link as from the row's edge, and the link leaves its tap area free.
	const item = await bounds(items.first());
	expect(link.left - box.right).toBeCloseTo(box.left - item.left, 0);
	expect(Math.round(link.left - item.left)).toBeGreaterThanOrEqual(44);
	const [name, preview] = await Promise.all([
		bounds(items.first().getByText("Ada", { exact: true })),
		bounds(items.first().getByText("Hello")),
	]);
	// It stays beside the name and the preview, not in the middle of a row with a status.
	expect(Math.abs(box.top + box.height / 2 - (name.top + preview.bottom) / 2)).toBeLessThanOrEqual(1.5);
	expect(Math.min(link.width, link.height)).toBeGreaterThanOrEqual(44);
});

test("the checkbox and the avatar move above the text at 200% text on a phone", async ({ colorScheme, page }) => {
	const thread = h(
		InboxThread,
		{
			avatar: h(Avatar, { alt: "", name: "Ada Lang" }),
			href: "#ada",
			selection: h(Checkbox, { label: h(VisuallyHidden, null, "Select Ada") }),
			sender: "Ada Lang",
			status: h(Badge, { tone: "warning" }, "Waiting"),
		},
		"Hello",
	);
	await openUI(page, h(Panel, null, h(Inbox, { "aria-label": "Support" }, thread)), colorScheme);
	await enlarge(page, 320);
	const link = page.getByRole("link");
	const box = await bounds(page.getByRole("checkbox"));
	const portrait = await bounds(link.locator(".baui-avatar"));
	const name = await bounds(link.getByText("Ada Lang"));
	const status = await bounds(link.getByText("Waiting"));
	expect((await bounds(link)).top).toBeGreaterThanOrEqual(box.bottom);
	expect(name.top).toBeGreaterThanOrEqual(portrait.bottom);
	expect(name.left).toBeCloseTo(portrait.left, 0);
	expect(await brokenWords(link)).toEqual([]);
	expect(status.right).toBeLessThanOrEqual((await bounds(page.getByRole("listitem"))).right);
});

test("the dot of an unread thread without a preview stands at the middle of its name", async ({
	colorScheme,
	page,
}) => {
	const thread = h(InboxThread, { href: "#a", sender: "Ada", unreadLabel: "Unread" });
	await openUI(page, h(Inbox, { "aria-label": "Support" }, thread), colorScheme);
	const [dot, name] = await Promise.all([bounds(page.locator(".baui-thread-unread")), bounds(page.getByText("Ada"))]);
	expect(Math.abs(dot.top + dot.height / 2 - (name.top + name.height / 2))).toBeLessThanOrEqual(1);
});
