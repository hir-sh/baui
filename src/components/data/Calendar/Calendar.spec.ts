import { activateFirst } from "@e2e/activate";
import { bounds } from "@e2e/bounds";
import { checkFocus, checkTarget } from "@e2e/checks";
import { expect, test } from "@e2e/fixture";
import { mountUI } from "@e2e/mount";
import { openUI } from "@e2e/ui";
import type { Locator } from "@playwright/test";
import { createElement as h } from "react";

import Button from "@/components/actions/Button";
import Panel from "@/components/layout/Panel";
import Shell from "@/components/layout/Shell";

import Calendar from "./Calendar";

test("weekdays and two-digit dates stay legible as the available space changes", async ({ colorScheme, page }) => {
	const calendar = h(Calendar, { lang: "en-US", month: "2026-12" });
	await page.setViewportSize({ width: 768, height: 800 });
	await openUI(page, h(Panel, null, calendar), colorScheme);
	const monday = page.getByRole("columnheader", { name: "Monday" });
	await expect(monday).toHaveText("Mon", { useInnerText: true });
	await page.setViewportSize({ width: 375, height: 667 });
	await page.evaluate(() => {
		document.documentElement.style.fontSize = "200%";
	});
	await expect(page.getByRole("columnheader")).toHaveText(["M", "T", "W", "T", "F", "S", "S"], {
		useInnerText: true,
	});
	for (const width of [375, 320]) {
		await page.setViewportSize({ width, height: 667 });
		const split = await page.getByRole("time").evaluateAll((days) =>
			days
				.filter((day) => {
					const text = document.createRange();
					text.selectNodeContents(day);
					return (
						text.getClientRects().length > 1 ||
						text.getBoundingClientRect().width > day.getBoundingClientRect().width
					);
				})
				.map((day) => day.textContent),
		);
		expect(split).toEqual([]);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
	}
});

test("links and buttons expose the full date under named week headers", async ({ colorScheme, hasTouch, page }) => {
	const month = h(Calendar, {
		lang: "en-US",
		month: "2024-02",
		renderDay: ({ date, day, label }) =>
			day === "1"
				? h("a", { href: `#${date}`, "aria-label": label, "aria-current": "date" }, day)
				: h(
						"button",
						{ type: "button", "aria-label": label, "aria-pressed": day === "12", disabled: day === "2" },
						day,
					),
	});
	await openUI(page, month, colorScheme);
	const grid = page.getByRole("table", { name: "February 2024" });
	await expect(grid.getByRole("columnheader", { name: "Thursday" })).toBeVisible();
	await expect(grid.getByRole("button", { name: "Friday, February 2, 2024" })).toBeDisabled();
	await expect(grid.getByRole("button", { pressed: true })).toHaveText("12");
	const first = grid.getByRole("link", { name: "Thursday, February 1, 2024" });
	await checkTarget(first, 40);
	await activateFirst(first, hasTouch);
	await expect(page).toHaveURL(/#2024-02-01$/u);
});

test("date buttons stay inside their cells in a panel within the shell", async ({ colorScheme, page }) => {
	const month = h(Calendar, {
		lang: "en-US",
		month: "2024-02",
		renderDay: ({ day, label }) => h(Button, { "aria-label": label, "aria-pressed": day === "12" }, day),
	});
	await openUI(page, h(Shell, null, h(Panel, null, month)), colorScheme);
	const dates = page.getByRole("button");
	await expect(dates).toHaveCount(29);
	const overlaps = await dates.evaluateAll((buttons) =>
		buttons
			.filter((button) => {
				const cell = button.closest("td")?.getBoundingClientRect();
				const date = button.getBoundingClientRect();
				return !cell || date.left < cell.left || date.right > cell.right;
			})
			.map((button) => button.textContent),
	);
	expect(overlaps).toEqual([]);
});

// A range picker that prints the range it holds, for the specs that pick days.
const rangePicker = `import { useState } from "react";
	import Calendar from "./src/components/data/Calendar";
	const App = () => {
		const [range, setRange] = useState();
		return h("div", null,
			h(Calendar, { lang: "en-US", min: "2026-12-03", month: "2026-12", selected: range, onSelectDate: (date, next) => setRange(next) }),
			h("output", null, range ? [range.start, range.end ?? "open"].join(" to ") : "None"));
	};
	render(h(App));`;

test("keyboard users pick a range while days before min stay out of reach", async ({ colorScheme, page }) => {
	await mountUI(page, rangePicker, colorScheme);
	const state = page.getByRole("status");
	await expect(state).toHaveText("None");
	await page.keyboard.press("Tab");
	await expect(page.getByRole("button", { name: "Thursday, December 3, 2026" })).toBeFocused();
	await page.keyboard.press("Enter");
	await expect(state).toHaveText("2026-12-03 to open");
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("ArrowRight");
	await page.keyboard.press("Space");
	await expect(state).toHaveText("2026-12-03 to 2026-12-05");
	const inside = page.getByRole("cell").filter({ has: page.getByRole("button", { name: /December 4,/u }) });
	await expect(inside).toHaveAttribute("data-range", "inside");
	await expect(page.getByRole("button", { pressed: true })).toHaveCount(3);
	await expect(page.getByRole("button", { name: /December 2,/u })).toBeDisabled();
});

const press = (button: Locator, touch: boolean) => (touch ? button.tap() : button.click());

// An app that shows the next month a moment later, as one that loads closed days would.
const monthPicker = (dir: string) => `import { useState } from "react";
	import Calendar from "./src/components/data/Calendar";
	import Panel from "./src/components/layout/Panel";
	const App = () => {
		const [month, setMonth] = useState("2026-12");
		return h(Panel, { dir: "${dir}" }, h(Calendar, {
			lang: "en-US", min: "2026-12-03", month, nextLabel: "Next month", previousLabel: "Previous month",
			selected: "2026-12-30", onMonthChange: (next) => setTimeout(setMonth, 50, next), onSelectDate: () => undefined,
		}));
	};
	render(h(App));`;

for (const [dir, forward, back] of [
	["ltr", "ArrowRight", "ArrowLeft"],
	["rtl", "ArrowLeft", "ArrowRight"],
] as const) {
	test(`keys cross into the next month in ${dir} and focus follows unless it moved on`, async ({
		colorScheme,
		page,
	}) => {
		await mountUI(page, monthPicker(dir), colorScheme);
		const day = (name: string) => page.getByRole("button", { name });
		await day("Wednesday, December 30, 2026").focus();
		await page.keyboard.press(forward);
		await checkFocus(day("Thursday, December 31, 2026"));
		await page.keyboard.press(forward);
		// Another key before the month appears must not lose focus.
		await page.keyboard.press("Shift");
		await checkFocus(day("Friday, January 1, 2027"));
		await page.keyboard.press(back);
		await checkFocus(day("Thursday, December 31, 2026"));
		await page.keyboard.press("PageDown");
		const next = page.getByRole("button", { name: "Next month" });
		await next.focus();
		await expect(page.getByRole("table", { name: "January 2027" })).toBeVisible();
		await expect(next).toBeFocused();
	});

	test(`month buttons work by touch, stop at min and stay together at 200% text in ${dir}`, async ({
		colorScheme,
		hasTouch,
		page,
	}) => {
		await mountUI(page, monthPicker(dir), colorScheme);
		const [previous, next] = [page.getByLabel("Previous month"), page.getByLabel("Next month")];
		await expect(previous).toBeDisabled();
		await press(next, hasTouch);
		await expect(page.getByRole("table", { name: "January 2027" })).toBeVisible();
		await expect(previous).toBeEnabled();
		await page.evaluate(() => {
			document.documentElement.style.fontSize = "200%";
		});
		for (const width of [320, 375, 430]) {
			await page.setViewportSize({ width, height: 700 });
			const [one, two] = [await bounds(previous), await bounds(next)];
			expect(one.top, `${String(width)}px`).toBe(two.top);
			expect(Math.min(one.width, two.width), `${String(width)}px`).toBeGreaterThanOrEqual(44);
		}
	});
}

test("a tap or the keyboard picks the first open day", async ({ colorScheme, hasTouch, page }) => {
	await mountUI(page, rangePicker, colorScheme);
	const first = page.getByRole("button", { name: "Thursday, December 3, 2026" });
	await activateFirst(first, hasTouch);
	await expect(page.getByRole("status")).toHaveText("2026-12-03 to open");
	await expect(first).toHaveAttribute("aria-pressed", "true");
});

// The painted part of a day, and the corners it rounds.
const shape = (day: Locator) =>
	day.evaluate((node) => {
		const [box, style] = [node.getBoundingClientRect(), getComputedStyle(node)];
		return {
			start: box.left + Number.parseFloat(style.borderLeftWidth),
			end: box.right - Number.parseFloat(style.borderRightWidth),
			fill: style.backgroundClip,
			rounded: [style.borderTopLeftRadius, style.borderTopRightRadius].map((radius) => radius !== "0px"),
		};
	});

const december = { lang: "en-US", month: "2026-12" };

test("days picked one by one stay apart from their neighbors", async ({ colorScheme, page }) => {
	const renderDay = ({ day, label }: { day: string; label: string }) =>
		h("button", { type: "button", "aria-label": label, "aria-pressed": day === "24" || day === "25" }, day);
	await openUI(page, h(Calendar, { ...december, renderDay }), colorScheme);
	const picked = page.getByRole("button", { pressed: true });
	const [first, second] = [await shape(picked.first()), await shape(picked.last())];
	expect(first.fill).toBe("padding-box");
	expect(second.start - first.end).toBeGreaterThanOrEqual(3);
	expect([...first.rounded, ...second.rounded]).toEqual([true, true, true, true]);
});

test("a two-day range joins into one shape within a week and splits at the week's end", async ({
	colorScheme,
	page,
}) => {
	for (const [start, end, joined] of [
		["2026-12-24", "2026-12-25", true],
		["2026-12-13", "2026-12-14", false],
	] as const) {
		const range = { selected: { start, end }, onSelectDate: () => undefined };
		await openUI(page, h(Calendar, { ...december, ...range }), colorScheme);
		const picked = page.getByRole("button", { pressed: true });
		await expect(picked).toHaveText([start.slice(8), end.slice(8)]);
		const [first, second] = [await shape(picked.first()), await shape(picked.last())];
		expect(Math.abs(second.start - first.end) < 0.1).toBe(joined);
		expect([...first.rounded, ...second.rounded]).toEqual([true, !joined, !joined, true]);
	}
});
