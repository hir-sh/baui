import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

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
