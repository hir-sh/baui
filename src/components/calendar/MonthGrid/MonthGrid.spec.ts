import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { type ComponentProps, createElement as h } from "react";

import EventItem from "@/components/calendar/EventItem";
import Panel from "@/components/layout/Panel";

import MonthGrid from "./MonthGrid";

const month: ComponentProps<typeof MonthGrid> = {
	date: "2026-12-16",
	events: () => [],
	labelledBy: "month",
	labels: {
		previous: "Previous",
		next: "Next",
		today: "Today",
		categories: "Categories",
		allDay: "All day",
		noEvents: "None",
		more: (count: number) => `+${String(count)}`,
		events: (count: number) => `${String(count)} events`,
	},
	lang: "en-US",
	max: 3,
	today: "2026-12-10",
	weekStartsOn: 1,
	onDateChange: () => undefined,
};
const grid = h(MonthGrid, month);

test("dates keep their own line in every column at 200% text and mark today and the selection", async ({
	colorScheme,
	page,
}) => {
	await openUI(page, h(Panel, null, h("h2", { id: "month" }, "December 2026"), grid), colorScheme);
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	const split = await page.locator(".baui-month-date > span").evaluateAll((dates) =>
		dates
			.filter((date) => {
				const cell = date.closest("td")?.getBoundingClientRect();
				const box = date.getBoundingClientRect();
				return !cell || box.left < cell.left - 1 || box.right > cell.right + 1 || box.height > 60;
			})
			.map((date) => date.textContent),
	);
	expect(split).toEqual([]);
	const today = page.getByRole("button", { name: "Thursday, December 10, 2026, 0 events" });
	await expect(today).toHaveAttribute("aria-current", "date");
	const forced = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
	const selected = page.locator("td[data-selected=true]");
	await expect(selected).toHaveCSS(forced ? "border-top-style" : "box-shadow", forced ? "double" : /inset/u);
	const date = today.locator("span");
	await expect(date).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
	// Forced colors paint the page color behind text, which hid the number in its circle.
	await date.scrollIntoViewIfNeeded();
	const [circle, text] = [await bounds(date), await textBounds(date)];
	expect(await painted(page, text.left + 1, text.top + 1)).toEqual(
		await painted(page, (circle.left + circle.right) / 2, circle.top + 4),
	);
});

const full = Array.from({ length: 6 }, (_, index) => {
	const id = `event-${String(index)}`;
	const event = { id, title: id, start: "2026-12-16", end: "2026-12-16", category: "post" };
	return h(EventItem, { key: id, category: { id: "post", label: "Post", tone: "blue" }, event, label: id });
});
const events = (day: string) => (day === month.date ? full : []);

test("the dots of a full day stay inside it on a phone", async ({ colorScheme, page }) => {
	await page.setViewportSize({ width: 360, height: 800 });
	const busy = h(MonthGrid, { ...month, events, max: 6 });
	await openUI(page, h(Panel, null, h("h2", { id: "month" }, "December 2026"), busy), colorScheme);
	const cell = page.locator("td[data-selected=true]");
	const day = await bounds(cell);
	const dots = cell.locator(".baui-event:visible");
	await expect(dots).toHaveCount(4);
	const [first, last] = [await bounds(dots.first()), await bounds(dots.last())];
	expect(first.left).toBeGreaterThan(day.left);
	expect(last.right).toBeLessThan(day.right);
});

test("focus follows the keys inside a shadow root, also into another month", async ({ colorScheme, page }) => {
	await mountUI(
		page,
		`import { createPortal } from "react-dom";
		import EventCalendar from "./src/components/calendar/EventCalendar";
		import { calendarLabels, categories, events } from "./stories/calendar";
		const calendar = { categories, defaultDate: "2026-12-10", events, labels: calendarLabels, lang: "en-US" };
		const host = document.querySelector("main").appendChild(document.createElement("div"));
		const shadow = host.attachShadow({ mode: "open" });
		shadow.append(document.querySelector("style").cloneNode(true));
		render(createPortal(h(EventCalendar, calendar), shadow));`,
		colorScheme,
	);
	const day = (date: string) => page.locator(`main > div [data-day="${date}"]`);
	await day("2026-12-10").focus();
	for (const [key, next] of [
		["ArrowRight", "2026-12-11"],
		["PageDown", "2027-01-11"],
	] as const) {
		await page.keyboard.press(key);
		await expect(day(next)).toBeFocused();
	}
});
