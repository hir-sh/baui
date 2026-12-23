import { bounds, inline, textBounds } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";
import InboxThread from "@/components/messaging/InboxThread";

import Inbox from "./Inbox";

test("inbox links fit a narrow sidebar and retain their full accessible preview", async ({ colorScheme, page }) => {
	const preview = "Please confirm the collection time for all of the replacement bikes before pickup";
	const inbox = h(
		Inbox,
		{ "aria-label": "Messages", style: { maxWidth: "16rem" } },
		h(InboxThread, { href: "#order", sender: "Jules", "aria-current": "page" }, "Order 1523"),
		h(InboxThread, { href: "#replacement", sender: "Dana", unreadLabel: "Unread", meta: "15:30" }, preview),
	);
	await openUI(page, inbox, colorScheme);
	const list = page.getByRole("list", { name: "Messages" });
	await expect(list.getByRole("listitem")).toHaveCount(2);
	await expect(list.getByRole("link", { name: /Jules/u })).toHaveAttribute("aria-current", "page");
	await checkTarget(list.getByRole("link", { name: /Dana.*before pickup.*Unread/u }));
	await expect(page.getByText(preview)).toHaveCSS("text-overflow", "ellipsis");
});

test("shows the empty message only while no thread matches", async ({ colorScheme, page }) => {
	const empty = "No conversations match";
	const lists = h(
		"div",
		null,
		h(Inbox, { "aria-label": "Filtered", empty }),
		h(Inbox, { "aria-label": "Recent", empty }, h(InboxThread, { href: "#a", sender: "Ada" }, "Hello")),
	);
	await openUI(page, lists, colorScheme);
	await expect(page.getByRole("list", { name: "Filtered" }).getByText(empty)).toBeVisible();
	await expect(page.getByRole("list", { name: "Recent" }).getByText(empty)).toBeHidden();
	await expect(page.getByRole("list", { name: "Recent" }).getByRole("listitem")).toHaveCount(1);
});

test("threads in a panel line up with its heading and keep their fill inside it", async ({ colorScheme, page }) => {
	for (const dir of ["ltr", "rtl"]) {
		const thread = h(InboxThread, { "aria-current": "page", href: "#a", meta: "10:15", sender: "Ada" }, "Hello");
		const content = [h(Heading, { key: "title" }, "Messages"), h(Inbox, { key: "list" }, thread)];
		for (const inner of [content, h(Stack, null, content)]) {
			await openUI(page, h(Panel, { "aria-label": "Support", dir }, inner), colorScheme);
			const [heading, sender, time, row, panel] = await Promise.all([
				textBounds(page.getByRole("heading", { name: "Messages" })),
				textBounds(page.getByText("Ada")),
				textBounds(page.getByText("10:15")),
				bounds(page.getByRole("listitem")),
				bounds(page.getByRole("region")),
			]);
			expect(inline(sender, dir).start).toBeCloseTo(inline(heading, dir).start, 0);
			const inset = inline(sender, dir).start - inline(panel, dir).start;
			expect(inline(panel, dir).end - inline(time, dir).end).toBeCloseTo(inset, 0);
			expect(row.left).toBeGreaterThan(panel.left);
			expect(row.right).toBeLessThan(panel.right);
		}
	}
});
