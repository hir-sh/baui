import { checkFocus } from "@e2e/checks";
import { checkState, expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator, Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import EventCalendar from "./EventCalendar";

const categories = [
	{ id: "post", label: "Post", tone: "blue" },
	{ id: "reel", label: "Reel", tone: "peach" },
] as const;

const at = (id: string, title: string, start: string, category = "post") => ({
	id,
	title,
	start,
	end: start,
	category,
});

const events = [
	at("roast", "Weekend roast spotlight with a much longer title than fits", "2026-12-05T11:30"),
	at("farmers", "Meet the farmers", "2026-12-10T09:30"),
	at("report", "Weekly report", "2026-12-10T13:00", "reel"),
	at("wrap", "Gift wrapping station", "2026-12-10T15:00"),
	at("sweater", "Ugly sweater giveaway", "2026-12-10T17:00", "reel"),
];

// The texts travel as JSON into the live page, which adds the same count functions there.
const texts = {
	previous: "Previous month",
	next: "Next month",
	today: "Today",
	categories: "Show categories",
	allDay: "All day",
	noEvents: "Nothing planned",
};

const props = { categories, events, lang: "en-US", now: "2026-12-10T08:00" };

const staticCalendar = (rest: Partial<ComponentProps<typeof EventCalendar>> = {}) =>
	h(EventCalendar, {
		...props,
		...rest,
		labels: { ...texts, more: (count) => `+${String(count)} more`, events: (count) => `${String(count)} events` },
		eventHref: (event) => `#${event.id}`,
	});

const open = async (day: Locator, touch: boolean) => {
	if (touch) {
		await day.tap({ position: { x: 8, y: 8 } });
	} else {
		await day.press("Enter");
	}
};

const tenth = (page: Page) => page.getByRole("button", { name: "Thursday, December 10, 2026, 4 events" });

const size = async (page: Page, name: RegExp) => {
	const box = await page.getByRole("table").getByRole("link", { name }).boundingBox();
	return Math.max(box?.width ?? 0, box?.height ?? 0);
};

test("chips fit wide days, dots fit phone days, and long titles stay on one line", async ({ colorScheme, page }) => {
	await openUI(page, staticCalendar(), colorScheme);
	const grid = page.getByRole("table", { name: "December 2026" });
	await expect(grid.getByRole("cell")).toHaveCount(35);
	const wide = (page.viewportSize()?.width ?? 0) >= 768;
	expect((await size(page, /^Weekend roast/u)) > 10).toBe(wide);
	expect(
		await page
			.getByRole("table")
			.getByRole("link", { name: /^Weekend roast/u })
			.evaluate((chip) => chip.clientHeight),
	).toBeLessThan(24);
	await expect(grid.getByRole("button", { name: "+2 more" })).toBeVisible({ visible: wide });
	const day = await tenth(page).boundingBox();
	expect(Math.min(day?.width ?? 0, day?.height ?? 0)).toBeGreaterThanOrEqual(30);
});

test("a day opens its full list with a tap, click or Enter, without scripts too", async ({
	colorScheme,
	hasTouch,
	noScripts,
	page,
}) => {
	for (const target of [noScripts, page]) {
		await openUI(target, staticCalendar(), colorScheme);
		await open(tenth(target), hasTouch);
		const list = target.getByRole("region", { name: "Thursday, December 10, 2026" });
		await expect(list).toBeVisible();
		await expect(list.getByRole("link")).toHaveCount(4);
		await expect(list.getByRole("link").first()).toHaveText(/Meet the farmers/u);
	}
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(page.getByRole("region", { name: "Thursday, December 10, 2026" })).toBeHidden();
});

test("among the dots of a phone an event that waits is a ring and a canceled one a dash, and both say so", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 390, height: 800 });
	const items = [
		at("latte", "Latte art", "2026-12-10T09:30"),
		{ ...at("brew", "Cold brew", "2026-12-10T13:00"), waiting: "Needs your OK" },
		{ ...at("tour", "Roastery tour", "2026-12-10T15:00"), canceled: "Canceled" },
	];
	await openUI(page, staticCalendar({ events: items }), colorScheme);
	const dots = page.locator("td .baui-event > a");
	const look = (dot: Locator) =>
		dot.evaluate((node) => {
			const [fill, edge] = [getComputedStyle(node, "::before"), getComputedStyle(node, "::after")];
			return [fill.content, edge.content === "none" ? "none" : edge.borderTopStyle];
		});
	expect(await look(dots.first())).toEqual(['""', "none"]);
	expect(await look(dots.nth(1))).toEqual(["none", "solid"]);
	expect(await look(dots.last())).toEqual(['""', "none"]);
	const height = (dot: Locator) => dot.evaluate((node) => parseFloat(getComputedStyle(node, "::before").height));
	expect(await height(dots.last())).toBeLessThan((await height(dots.first())) / 2);
	await expect(dots.nth(1)).toHaveAccessibleName(/^Cold brew.*Needs your OK$/u);
	await expect(dots.last()).toHaveAccessibleName(/^Roastery tour.*Canceled$/u);
	await openUI(page, staticCalendar({ defaultDate: "2026-12-10", defaultView: "day", events: items }), colorScheme);
	const dot = page.locator(".baui-week-day:has(:checked) [data-tone]").first();
	const same = await dot.evaluate((node) => getComputedStyle(node).backgroundColor === getComputedStyle(node).color);
	expect(same, "On the filled day a dot has the color of its text").toBe(true);
});

test("Keyboard moves between days and opens a day in a live calendar", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import EventCalendar from "./src/components/calendar/EventCalendar";
		render(h(EventCalendar, {
			...${JSON.stringify(props)},
			eventHref: (event) => "#" + event.id,
			labels: { ...${JSON.stringify(texts)}, more: (count) => "+" + count + " more", events: (count) => count + " events" },
		}));`,
		colorScheme,
	);
	await tenth(page).focus();
	await page.keyboard.press("ArrowRight");
	const friday = page.getByRole("button", { name: "Friday, December 11, 2026, 0 events" });
	await checkFocus(friday);
	await expect(friday.locator("xpath=..")).toHaveAttribute("data-selected", "true");
	await page.keyboard.press("PageDown");
	await expect(page.getByRole("heading", { name: "January 2027" })).toBeVisible();
	await checkFocus(page.getByRole("button", { name: "Monday, January 11, 2027, 0 events" }));
	await page.keyboard.press("PageUp");
	await page.keyboard.press("ArrowLeft");
	await checkFocus(tenth(page));
	await page.keyboard.press("Enter");
	const list = page.getByRole("region", { name: "Thursday, December 10, 2026" });
	await expect(list).toBeVisible();
	await page.keyboard.press("Tab");
	await checkFocus(list.getByRole("link").first());
	await checkState(page);
	await page.keyboard.press("Escape");
	await expect(list).toBeHidden();
	await expect(tenth(page)).toBeFocused();
});

test("Focus follows into another month when the caller accepts the move later", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { useState } from "react";
		import EventCalendar from "./src/components/calendar/EventCalendar";
		const App = () => {
			const [date, setDate] = useState("2026-12-10");
			return h(EventCalendar, {
				...${JSON.stringify(props)},
				date,
				labels: { ...${JSON.stringify(texts)}, more: (count) => "+" + count + " more", events: (count) => count + " events" },
				onDateChange: (next) => setTimeout(setDate, 50, next),
			});
		};
		render(h(App));`,
		colorScheme,
	);
	await tenth(page).focus();
	await page.keyboard.press("PageDown");
	await expect(page.getByRole("heading", { name: "January 2027" })).toBeVisible();
	await checkFocus(page.getByRole("button", { name: "Sunday, January 10, 2027, 0 events" }));
});

const dayView = (dir: string, max?: string) =>
	h(
		"div",
		{ dir, style: max === undefined ? {} : { "--baui-day-view-max": max } },
		h(EventCalendar, {
			...props,
			defaultDate: "2026-12-10",
			defaultView: "day",
			labels: {
				...texts,
				more: String,
				events: String,
				views: { name: "View", day: "Day", month: "Month", previousDay: "Previous day", nextDay: "Next day" },
			},
		}),
	);

// Distance of an element's sides from the left and right content edges of its panel.
const insets = (element: Locator) =>
	element.evaluate((node) => {
		const panel = node.closest(".baui-event-calendar") ?? node;
		const { paddingLeft, paddingRight } = getComputedStyle(panel);
		const box = node.getBoundingClientRect();
		const start = panel.getBoundingClientRect().left + panel.clientLeft;
		return {
			left: Math.round(Math.abs(box.left - start - Number.parseFloat(paddingLeft))),
			right: Math.round(Math.abs(start + panel.clientWidth - Number.parseFloat(paddingRight) - box.right)),
		};
	});

test("The day view fills a wide panel", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	await openUI(page, dayView("ltr"), colorScheme);
	const cards = page.locator(".baui-event > span");
	await expect(cards).toHaveCount(4);
	for (const card of await cards.all()) {
		expect((await insets(card)).right).toBe(0);
	}
});

test("The week's outer days line up with the timeline, also under an app's own width limit", async ({
	colorScheme,
	page,
}) => {
	await page.setViewportSize({ width: 1280, height: 800 });
	for (const [dir, max] of [["ltr"], ["rtl"], ["ltr", "30rem"], ["rtl", "30rem"]] as const) {
		await openUI(page, dayView(dir, max), colorScheme);
		const timeline = await insets(page.locator(".baui-day-timeline"));
		expect(timeline.left === 0 && timeline.right === 0).toBe(max === undefined);
		const week = page.locator(".baui-week-day");
		await expect(week).toHaveCount(7);
		const days = await Promise.all((await week.all()).map(insets));
		expect({
			left: Math.min(...days.map((day) => day.left)),
			right: Math.min(...days.map((day) => day.right)),
		}).toEqual(timeline);
	}
});
