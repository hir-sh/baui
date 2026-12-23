import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import EventCalendar from "@/components/calendar/EventCalendar";

const at = (id: string, start: string, category: string) => ({ id, title: id, start, end: start, category });

const props: ComponentProps<typeof EventCalendar> = {
	categories: [
		{ id: "post", label: "Post", tone: "blue" },
		{ id: "story", label: "Story", tone: "pink" },
	],
	defaultDate: "2026-12-10",
	defaultView: "day",
	eventHref: (event: { id: string }) => `#${event.id}`,
	events: [
		at("Winter launch", "2026-12-10T11:30", "post"),
		at("Behind the counter with a much longer title", "2026-12-10T17:00", "story"),
		at("Late recap", "2026-12-10T21:00", "post"),
	],
	labels: {
		previous: "Previous month",
		next: "Next month",
		today: "Today",
		categories: "Show categories",
		allDay: "All day",
		noEvents: "Nothing planned",
		more: (count: number) => `+${String(count)} more`,
		events: (count: number) => `${String(count)} events`,
		views: { name: "View", day: "Day", month: "Month", previousDay: "Previous day", nextDay: "Next day" },
		now: (time: string) => `Now, ${time}`,
	},
	lang: "en-GB",
	now: "2026-12-10T20:50",
};
const day = h(EventCalendar, props);

// Categories tint their cards. Forced colors replace every fill with the system canvas.
const checkFills = async (cards: Locator) => {
	const fills = await cards.evaluateAll((nodes) => nodes.map((node) => getComputedStyle(node).backgroundColor));
	const forced = await cards.first().evaluate(() => matchMedia("(forced-colors: active)").matches);
	expect(fills[0] === fills[1]).toBe(forced);
	expect(fills[0]).toBe(fills[2]);
};

test("day cards share a time column, keep full targets and mark the current time", async ({ colorScheme, page }) => {
	await openUI(page, day, colorScheme);
	const cards = page.locator(".baui-event[data-variant=card] > a");
	await expect(cards).toHaveCount(3);
	for (const card of await cards.all()) {
		await checkTarget(card, 44);
	}
	await checkFills(cards);
	const times = page.locator(".baui-day-timeline > ol > li > span");
	const starts = await times.evaluateAll((nodes) => nodes.map((node) => Math.round(node.getBoundingClientRect().x)));
	expect(new Set(starts).size).toBe(1);
	const now = page.getByText("Now, 20:50");
	await expect(now).toBeVisible();
	const order = await page
		.locator(".baui-day-timeline > ol > li")
		.evaluateAll((nodes) => nodes.map((node) => node.textContent.slice(0, 5)));
	expect(order).toEqual(["11:30", "17:00", "Now, ", "21:00"]);
	await expect(page.getByRole("radio", { name: "Day", exact: true })).toBeChecked();
});

// The title gets 6em beside its mark, or the whole card width with the mark above it when the card is narrower.
test("at double text size every card keeps room for its title and the page never scrolls sideways", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, day, colorScheme);
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	const shortfalls = await page.locator(".baui-event[data-variant=card] .baui-event-text").evaluateAll((nodes) =>
		nodes.map((node) => {
			const card = node.closest("a") ?? node;
			const content = card.clientWidth - 2 * Number.parseFloat(getComputedStyle(card).paddingInlineStart);
			return Math.min(6 * Number.parseFloat(getComputedStyle(node).fontSize), content) - node.clientWidth;
		}),
	);
	expect(shortfalls).toHaveLength(3);
	for (const shortfall of shortfalls) {
		expect(shortfall).toBeLessThan(1);
	}
	expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(
		0,
	);
});

for (const [lang, times] of [
	["en-US", ["9:30 AM", "1:00 PM"]],
	["de-DE", ["09:30", "13:00"]],
	["ar-EG", ["٩:٣٠ ص", "١:٠٠ م"]],
] as const) {
	test(`times read the same beside a card and in its name in ${lang}`, async ({ colorScheme, page }) => {
		const events = [at("Launch", "2026-12-10T09:30", "post"), at("Recap", "2026-12-10T13:00", "story")];
		await openUI(page, h(EventCalendar, { ...props, events, lang, now: "2026-12-11T08:00" }), colorScheme);
		const rows = page.locator(".baui-day-timeline > ol > li");
		await expect(rows.locator("> span")).toHaveText([...times]);
		for (const [index, time] of times.entries()) {
			await expect(rows.nth(index).getByRole("link")).toContainText(time);
		}
	});
}

// The middle of the first line of a text.
const firstLine = (text: Locator) =>
	text.evaluate((node) => {
		const range = document.createRange();
		range.selectNodeContents(node);
		const [line] = range.getClientRects();
		return line ? (line.top + line.bottom) / 2 : Number.NaN;
	});

test("a time lines up with its card's first line, with or without a second one", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	const events = [
		at("Launch", "2026-12-10T09:30", "post"),
		at("Stocktake", "2026-12-10T13:00", "unknown"),
		at("Behind the counter with a much longer title", "2026-12-10T17:00", "unknown"),
	];
	await openUI(page, h(EventCalendar, { ...props, events, now: "2026-12-11T08:00" }), colorScheme);
	const rows = page.locator(".baui-day-timeline > ol > li");
	for (const [index, { title }] of events.entries()) {
		const time = await firstLine(rows.nth(index).locator("> span"));
		expect(Math.abs(time - (await firstLine(rows.nth(index).getByText(title).first()))), title).toBeLessThan(2);
	}
});
