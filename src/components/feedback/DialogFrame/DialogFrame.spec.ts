import { bounds, firstLine, inline, textBounds } from "@e2e/bounds";
import { brokenWords, enlarge } from "@e2e/brokenWords";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import { createElement as h, type ReactElement } from "react";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Dialog from "@/components/feedback/Dialog";
import Drawer from "@/components/feedback/Drawer";
import Carousel from "@/components/layout/Carousel";
import Cluster from "@/components/layout/Cluster";
import Stack from "@/components/layout/Stack";
import Inbox from "@/components/messaging/Inbox";
import InboxThread from "@/components/messaging/InboxThread";

const review = h(Dialog, {
	closeLabel: "Close",
	description: "We email the customer a tracking link.",
	footer: ["Cancel", "Ship order"].map((name) => h(Button, { key: name }, name)),
	heading: "Ship this order today?",
	id: "review",
});

test("large text keeps the close button beside the title and the action on top", async ({ colorScheme, page }) => {
	await openUI(page, review, colorScheme);
	await page.locator("dialog").evaluate((element: HTMLDialogElement) => {
		element.showModal();
	});
	const panel = page.getByRole("dialog", { name: "Ship this order today?" });
	await expect(panel).toHaveAccessibleDescription("We email the customer a tracking link.");
	const button = async (name: string) => bounds(panel.getByRole("button", { name }));
	expect((await button("Cancel")).top).toBe((await button("Ship")).top);
	expect((await button("Cancel")).right).toBeLessThan((await button("Ship")).left);
	for (const size of ["100%", "200%"]) {
		await enlarge(page, 320, size);
		const [heading, close] = [panel.getByRole("heading"), await button("Close")];
		expect(Math.abs(close.top + close.height / 2 - (await firstLine(heading))), size).toBeLessThan(3);
		expect(close.left, size).toBeGreaterThanOrEqual((await bounds(heading)).right);
		expect(await brokenWords(panel), size).toEqual([]);
		await checkState(page);
	}
	expect((await button("Ship")).bottom).toBeLessThanOrEqual((await button("Cancel")).top);
	expect((await button("Ship")).width).toBe((await button("Cancel")).width);
});

test("a title that an app puts beside its own close button starts as high as a framed one", async ({
	colorScheme,
	page,
}) => {
	const close = h(IconButton, { "aria-label": "Close" }, "×");
	const own = h(Cluster, { justify: "between" }, h("h2", null, "New photos"), close);
	const top = async (dialog: ReactElement) => {
		await openUI(page, dialog, colorScheme);
		const panel = await bounds(page.getByRole("dialog"));
		return (await textBounds(page.getByRole("heading", { name: "New photos" }))).top - panel.top;
	};
	const framed = await top(h(Dialog, { closeLabel: "Close", heading: "New photos", open: true }, "Text"));
	expect(await top(h(Dialog, { open: true }, own, "Text"))).toBeCloseTo(framed, 0);
	const line = await bounds(page.locator(".baui-cluster"));
	await openUI(page, h(Dialog, { "aria-label": "Photos", open: true }, h("p", null, "Text"), own), colorScheme);
	const button = await bounds(page.getByRole("button", { name: "Close" }));
	const lower = await bounds(page.locator(".baui-cluster"));
	expect(lower.height, "Below other content the button keeps its room").toBeCloseTo(button.height, 0);
	expect(line.height).toBeLessThan(lower.height);
});

test("a framed form starts at its first field, unless that is out of view or the app chose the title", async ({
	colorScheme,
	page,
}) => {
	const starts = [
		["Rename", "0", "textbox", 600, "undefined"],
		["Terms", "150vh", "button", 600, "undefined"],
		// This low a window has no room for a body of its own, so the whole dialog scrolls.
		["Low window", "150vh", "button", 300, "undefined"],
		["Choose a size", "0", "heading", 600, `"title"`],
	] as const;
	for (const [heading, height, role, high, initialFocus] of starts) {
		await page.setViewportSize({ width: 768, height: high });
		await mountUI(
			page,
			`import { Button, Dialog, Input } from "./src";
			render(h("div", null,
				h(Button, { command: "show-modal", commandfor: "edit" }, "Open"),
				h(Dialog, { closeLabel: "Close", heading: "${heading}", id: "edit", initialFocus: ${initialFocus} },
					h("form", null, h("div", { style: { height: "${height}" } }), h(Input, { "aria-label": "Name" })))));`,
			colorScheme,
		);
		await page.getByRole("button", { name: "Open" }).press("Enter");
		await expect(page.getByRole("dialog", { name: heading }).getByRole(role)).toBeFocused();
	}
	// Nothing happens on a title, so it has no ring.
	await expect(page.getByRole("dialog").getByRole("heading")).toHaveCSS("outline-style", "none");
});

test("on a phone a row of photos runs to the dialog's edges while its slides line up with the title", async ({
	colorScheme,
	page,
}) => {
	const slides = ["Oak table", "Desk lamp", "Vase"].map((name) => h("li", { key: name }, name));
	const photos = h(Carousel, { "aria-label": "Photos" }, slides);
	for (const dir of ["ltr", "rtl"]) {
		await openUI(page, h(Drawer, { edge: "bottom", heading: "New photos", open: true }, photos), colorScheme, dir);
		await page.setViewportSize({ width: 390, height: 640 });
		const dialog = await bounds(page.getByRole("dialog"));
		const title = await textBounds(page.getByRole("heading", { name: "New photos" }));
		const row = await bounds(page.getByRole("list"));
		const slide = await bounds(page.getByRole("listitem").first());
		// A dialog can have a border of 1px.
		expect(Math.abs(row.left - dialog.left)).toBeLessThanOrEqual(1);
		expect(Math.abs(row.right - dialog.right)).toBeLessThanOrEqual(1);
		expect(inline(slide, dir).start).toBeCloseTo(inline(title, dir).start, 0);
		const body = page.locator(".baui-dialog-body");
		expect(await body.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
	}
});

test("a long inbox lines up with the title of its dialog, and only the body scrolls", async ({ colorScheme, page }) => {
	const threads = Array.from({ length: 24 }, (_, index) => {
		const sender = `Customer ${String(index + 1)}`;
		return h(InboxThread, { href: "/chat", key: sender, meta: "10:15", sender, unreadLabel: "Unread" });
	});
	const inbox = h(Inbox, { "aria-label": "Threads" }, threads);
	for (const dir of ["ltr", "rtl"]) {
		for (const content of [inbox, h(Stack, null, inbox)]) {
			await openUI(page, h(Dialog, { heading: "Messages", open: true }, content), colorScheme, dir);
			const title = await textBounds(page.getByRole("heading", { name: "Messages" }));
			const sender = await textBounds(page.getByText("Customer 1", { exact: true }));
			expect(inline(sender, dir).start).toBeCloseTo(inline(title, dir).start, 0);
			// The hidden words of unread threads scroll with the list.
			const dialog = page.getByRole("dialog");
			expect(await dialog.evaluate((element) => element.scrollHeight - element.clientHeight)).toBe(0);
		}
	}
});
