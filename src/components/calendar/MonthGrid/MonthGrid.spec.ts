import { expect, test } from "@e2e/fixture";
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
	await expect(today.locator("span")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
});
