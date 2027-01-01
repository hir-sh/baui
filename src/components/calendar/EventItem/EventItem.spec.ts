import { bounds } from "@e2e/bounds";
import { contrast } from "@e2e/color";
import { expect, test } from "@e2e/fixture";
import { painted, readable } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import type { CalendarCategory, CalendarEvent } from "@/types/calendar";

import EventItem from "./EventItem";

const inkOf = (text: Locator) => text.evaluate((node) => getComputedStyle(node).color);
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

// The same event in other states and looks.
const latte = { id: "a", title: "Latte art", start: "2026-12-22T13:00", end: "2026-12-22T13:30", category: "post" };
const show = (state: Pick<CalendarEvent, "canceled" | "waiting">, look: { card?: boolean; time?: string } = {}) =>
	h(EventItem, {
		category: { id: "post", label: "Post", tone: "blue" },
		event: { ...latte, ...state },
		eventHref: () => "#a",
		label: "Latte art",
		...look,
	});

test("an event that still waits has a dashed edge and says so in words, and keeps its size", async ({
	colorScheme,
	page,
}) => {
	const waiting = "Needs your OK";
	const items = [
		show({}),
		show({ waiting }),
		show({ waiting }, { card: true }),
		show({}, { time: "1:00 PM" }),
		show({ waiting }, { time: "1:00 PM" }),
	];
	await openUI(page, h("ul", { style: { maxWidth: "20rem" } }, ...items), colorScheme);
	const links = page.getByRole("link");
	const [plain, chip, card, free, row] = [links.first(), links.nth(1), links.nth(2), links.nth(3), links.last()];
	const edge = (link: Locator) => link.evaluate((node) => getComputedStyle(node, "::after").borderTopStyle);
	for (const [link, look] of [
		[plain, "none"],
		[chip, "dashed"],
		[card, "dashed"],
		[row, "none"],
	] as const) {
		expect(await edge(link)).toBe(look);
	}
	expect((await bounds(chip)).height).toBeCloseTo((await bounds(plain)).height, 1);
	expect((await bounds(row)).height).toBeCloseTo((await bounds(free)).height, 1);
	await expect(row.locator(".baui-event-mark")).toHaveCSS("border-top-style", "dashed");
	for (const link of [card, row]) {
		await expect(link.getByText(waiting)).toBeInViewport({ ratio: 1 });
	}
});

test("an event that does not take place loses its fill and has a line through its title", async ({
	colorScheme,
	page,
}) => {
	const looks = [{}, { card: true }, { time: "1:00 PM" }];
	const items = looks.flatMap((look) => [show({}, look), show({ canceled: "Skipped" }, look)]);
	await openUI(page, h("ul", { style: { maxWidth: "20rem" } }, ...items), colorScheme);
	const links = page.getByRole("link");
	const ground = await painted(page, 300, 600);
	for (const [index] of looks.entries()) {
		const [planned, canceled] = [links.nth(2 * index), links.nth(2 * index + 1)];
		const heading = canceled.locator("[dir=auto]");
		await expect(planned.locator("[dir=auto]")).toHaveCSS("text-decoration-line", "none");
		await expect(heading).toHaveCSS("text-decoration-line", "line-through");
		expect(contrast(await inkOf(heading), ground)).toBeGreaterThanOrEqual(4.5);
		expect((await bounds(canceled)).height).toBeCloseTo((await bounds(planned)).height, 1);
	}
	for (const link of [links.nth(1), links.nth(3)]) {
		const { bottom, right, top } = await bounds(link);
		expect(await painted(page, right - 12, (top + bottom) / 2), "The page shows through").toBe(ground);
		expect(await link.evaluate((node) => getComputedStyle(node, "::after").borderTopStyle)).toBe("solid");
	}
	await expect(links.last().locator(".baui-event-mark")).toHaveCSS("border-top-style", "solid");
	await expect(links.last().getByText("Skipped")).toBeInViewport({ ratio: 1 });
});

test("the small text of a card stays readable under the pointer", async ({ colorScheme, page }) => {
	// These two tints leave it the least contrast, one in light and one in dark mode.
	const tones = ["lavender", "mint"] as const;
	const card = (tone: (typeof tones)[number]) =>
		h(EventItem, {
			card: true,
			category: { id: "post", label: tone, tone },
			event: latte,
			eventHref: () => "#a",
			label: tone,
		});
	await openUI(page, h("ul", { style: { maxWidth: "20rem" } }, ...tones.map(card)), colorScheme);
	for (const tone of tones) {
		await page.getByRole("link", { name: tone }).hover();
		expect(await readable(page.locator(".baui-event-text").getByText(tone))).toBeGreaterThanOrEqual(4.5);
	}
});
