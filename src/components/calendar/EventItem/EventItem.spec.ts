import { bounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import type { CalendarCategory } from "@/types/calendar";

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

test("a card of an unknown category holds only its title, in the style of other titles", async ({
	colorScheme,
	page,
}) => {
	const event = { id: "a", title: "Latte art", start: "2026-12-22T13:00", end: "2026-12-22T13:30", category: "post" };
	const card = (category?: CalendarCategory) => h(EventItem, { card: true, category, event, label: "Latte art" });
	const known = card({ id: "post", label: "Post", tone: "blue" });
	await openUI(page, h("ul", null, known, card()), colorScheme);
	const [titles, texts] = [page.locator(".baui-event [dir=auto]"), page.locator(".baui-event-text")];
	const look = (text: Locator) =>
		text.evaluate((node) => {
			const { color, fontSize, fontWeight } = getComputedStyle(node);
			return { color, fontSize, fontWeight };
		});
	expect(await look(titles.last())).toEqual(await look(titles.first()));
	expect((await bounds(texts.last())).height).toBeCloseTo((await bounds(titles.last())).height, 1);
});
