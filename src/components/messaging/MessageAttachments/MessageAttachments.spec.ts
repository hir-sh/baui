import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Tile from "@/components/layout/Tile";
import ChatLog from "@/components/messaging/ChatLog";
import ChatMessage from "@/components/messaging/ChatMessage";

test("gives a tile in a message more room than its text, inside the corners of the bubble", async ({
	colorScheme,
	page,
}) => {
	const pot = h(Tile, { href: "/pot", title: "Clay pot", tone: "peach" });
	const thread = h(
		ChatLog,
		{ "aria-label": "Order" },
		h(ChatMessage, { attachments: pot, meta: "09:20", sender: "Avery Lee" }, "This one"),
		h(ChatMessage, { attachments: pot, outgoing: true, sender: "You" }),
	);
	await openUI(page, thread, colorScheme);
	for (const message of await page.getByRole("article").all()) {
		const bubble = message.locator(".baui-chat-bubble");
		const tile = message.getByRole("link");
		const [outer, inner] = [await bounds(bubble), await bounds(tile)];
		expect(inner.right - inner.left).toBeGreaterThan(180);
		expect(inner.left - outer.left).toBeCloseTo(outer.right - inner.right, 0);
		const corner = (element: Element) => Number.parseFloat(getComputedStyle(element).borderTopLeftRadius);
		expect(await tile.evaluate(corner)).toBeLessThan(await bubble.evaluate(corner));
	}
	const text = await textBounds(page.getByText("This one"));
	expect((await bounds(page.getByRole("link").first())).top - text.bottom).toBeGreaterThanOrEqual(6);
	const [bubble, alone] = [
		await bounds(page.locator(".baui-chat-bubble").last()),
		await bounds(page.getByRole("link").last()),
	];
	expect(alone.top - bubble.top).toBeLessThan(40);
});
