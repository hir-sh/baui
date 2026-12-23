import { bounds, textBounds } from "@e2e/bounds";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { painted } from "@e2e/painted";
import { openUI } from "@e2e/ui";
import { createElement as h } from "react";

import Panel from "@/components/layout/Panel";

import MonthGrid from "./MonthGrid";

const grid = h(MonthGrid, {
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
});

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
