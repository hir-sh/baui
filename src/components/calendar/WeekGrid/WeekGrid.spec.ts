import { bounds, inline } from "@e2e/bounds";
import { checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { calendarTexts } from "@e2e/setups/calendar";
import { openUI } from "@e2e/ui";
import type { Page } from "@playwright/test";
import { type ComponentProps, createElement as h } from "react";

import EventCalendar from "@/components/calendar/EventCalendar";

const at = (title: string, start: string, end: string, category = "post") => ({
	id: title,
	title,
	start,
	end,
	category,
});

const data = {
	categories: [
		{ id: "post", label: "Post", tone: "blue" },
		{ id: "story", label: "Story", tone: "pink" },
	],
	defaultDate: "2026-12-10",
	defaultView: "week",
	events: [
		at("Gift week", "2026-12-08", "2026-12-10"),
		at("Launch", "2026-12-10T09:00", "2026-12-10T11:00"),
		at("Photos", "2026-12-10T10:00", "2026-12-10T12:30", "story"),
		at("Behind the counter", "2026-12-10T14:00", "2026-12-10T14:30"),
		at("Night sync", "2026-12-11T17:00", "2026-12-12T09:00", "story"),
	],
	lang: "en-GB",
	now: "2026-12-10T13:15",
} as const satisfies Partial<ComponentProps<typeof EventCalendar>>;

const week = (dir = "ltr", props?: Partial<ComponentProps<typeof EventCalendar>>) =>
	h(
		"div",
		{ dir },
		h(EventCalendar, {
			...data,
			...props,
			labels: { ...calendarTexts, more: String, events: (count) => `${String(count)} events` },
			eventHref: ({ id }) => `#${id}`,
			onSlotSelect: () => undefined,
		}),
	);

const event = (page: Page, title: string) => page.getByRole("link", { name: title }).first();
const wide = { width: 1280, height: 900 };

for (const dir of ["ltr", "rtl"]) {
	test(`a wide week places events by the hour and side by side, ${dir}`, async ({ colorScheme, page }) => {
		await page.setViewportSize(wide);
		await openUI(page, week(dir), colorScheme);
		const [launch, photos, short, late, early, whole] = await Promise.all([
			bounds(event(page, "Launch")),
			bounds(event(page, "Photos")),
			bounds(event(page, "Behind the counter")),
			bounds(page.getByRole("link", { name: "Night sync" }).first()),
			bounds(page.getByRole("link", { name: "Night sync" }).last()),
			bounds(event(page, "Gift week")),
		]);
		const hour = photos.top - launch.top;
		expect(hour).toBeGreaterThan(40);
		expect(Math.abs(short.top - launch.top - 5 * hour)).toBeLessThan(2);
		expect(Math.abs(launch.height - 2 * hour)).toBeLessThan(4);
		expect(Math.abs(late.top - launch.top - 8 * hour)).toBeLessThan(2);
		expect(Math.abs(early.top - launch.top + 9 * hour)).toBeLessThan(2);
		expect(whole.bottom).toBeLessThan(early.top);
		expect(inline(launch, dir).end).toBeLessThanOrEqual(inline(photos, dir).start);
		expect(inline(photos, dir).end).toBeLessThan(inline(late, dir).start);
		expect(inline(late, dir).end).toBeLessThan(inline(early, dir).start);
		const now = await bounds(page.locator(".baui-day-now"));
		expect(Math.abs((now.top + now.bottom) / 2 - launch.top - 4.25 * hour)).toBeLessThan(2);
	});
}

test("the working hours stay as they are at night, and the list still says how late it is", async ({
	colorScheme,
	page,
}) => {
	const heights: number[] = [];
	const line = page.locator(".baui-day-now");
	await page.setViewportSize(wide);
	for (const now of ["2026-12-07T13:15", "2026-12-07T23:40"]) {
		await openUI(page, week("ltr", { events: data.events.slice(0, 4), now }), colorScheme);
		await expect(line).toBeVisible({ visible: now.endsWith("13:15") });
		heights.push((await bounds(page.locator(".baui-week-grid"))).height);
	}
	expect(heights[1]).toBe(heights[0]);
	await page.setViewportSize({ width: 375, height: 800 });
	await expect(line).toBeVisible();
	await expect(line).toContainText("23:40");
});

test("a narrow week lists its days with full targets, without scripts too", async ({
	colorScheme,
	noScripts,
	page,
}) => {
	for (const target of [noScripts, page]) {
		await target.setViewportSize({ width: 375, height: 800 });
		await openUI(target, week(), colorScheme);
		const days = target.getByRole("list", { name: "7 – 13 Dec 2026" }).locator("> li");
		await expect(days).toHaveCount(7);
		const [monday, tuesday] = [await days.nth(0).boundingBox(), await days.nth(1).boundingBox()];
		expect(tuesday?.x).toBe(monday?.x);
		expect(tuesday?.y).toBeGreaterThan(monday?.y ?? Infinity);
		await expect(days.nth(0)).toContainText("Nothing planned");
		await checkTarget(days.nth(0).getByRole("button", { name: /^Plan a post/u }));
		await checkTarget(event(target, "Behind the counter"));
	}
});

test("large text keeps the list and its dates on one line on a small phone", async ({ colorScheme, page }) => {
	await openUI(page, week(), colorScheme);
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	for (const width of [320, 1024]) {
		await page.setViewportSize({ width, height: 800 });
		const panel = await bounds(page.locator(".baui-event-calendar"));
		for (const date of await page.locator(".baui-week-date > [aria-hidden]").all()) {
			expect((await bounds(date)).height).toBeLessThan(100);
		}
		for (const card of await page.locator(".baui-event > a").all()) {
			expect((await bounds(card)).right).toBeLessThan(panel.right);
		}
		const [first, second] = [await bounds(event(page, "Launch")), await bounds(event(page, "Photos"))];
		expect(second.left).toBe(first.left);
	}
});
