import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import EventItem from "./EventItem";

const title = "The complete guide to brewing better coffee at home this winter";
const item = (time?: string) =>
	h(EventItem, {
		category: { id: "post", label: "Post", tone: "blue" },
		event: { id: "a", title, start: "2026-12-22T13:00", end: "2026-12-22T13:30", category: "post" },
		eventHref: () => "#guide",
		label: `${title}, 1:00 – 1:30 PM, Post`,
		time,
	});

test("chips cut long titles at their end in either direction and rows wrap them", async ({ colorScheme, page }) => {
	await openUI(
		page,
		h(
			"div",
			{ style: { maxWidth: "16rem" } },
			h("ul", { dir: "rtl", lang: "ar" }, item()),
			h("ul", null, item("1:00 – 1:30 PM")),
		),
		colorScheme,
	);
	const chip = page.getByRole("link").first();
	const row = page.getByRole("link").last();
	const text = chip.locator("[dir=auto]");
	await expect(text).toHaveCSS("text-overflow", "ellipsis");
	expect(await text.evaluate((node) => node.matches(":dir(ltr)") && node.scrollWidth > node.clientWidth)).toBe(true);
	expect((await row.boundingBox())?.height ?? 0).toBeGreaterThan(48);
	await expect(row.locator("[dir=auto]")).toHaveText(title);
});
