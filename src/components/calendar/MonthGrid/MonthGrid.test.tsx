import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import MonthGrid from "./MonthGrid";

const labels = {
	previous: "Previous",
	next: "Next",
	today: "Today",
	categories: "Categories",
	allDay: "All day",
	noEvents: "None",
	more: (count: number) => `+${String(count)}`,
	events: (count: number) => `${String(count)} events`,
};

const grid = (date: string, weekStartsOn: number, lang = "en-US") => (
	<>
		<h2 id="title">Month</h2>
		<MonthGrid
			date={date}
			events={() => []}
			labelledBy="title"
			labels={labels}
			lang={lang}
			max={3}
			today="2000-01-01"
			weekStartsOn={weekStartsOn}
			onDateChange={vi.fn()}
		/>
	</>
);

it("covers six weeks when a month starts late in the week and four when it fits exactly", () => {
	const { rerender } = render(grid("2026-08-14", 1));
	expect(within(screen.getByRole("table", { name: "Month" })).getAllByRole("row")).toHaveLength(7);
	const days = () => screen.getAllByRole("button").map((button) => button.textContent);
	expect(days()).toHaveLength(42);
	expect(days()[0]).toBe("27");
	expect(days().at(-1)).toBe("6");
	expect(screen.queryByRole("button", { current: "date" })).not.toBeInTheDocument();
	rerender(grid("2021-02-01", 1));
	expect(screen.getAllByRole("row")).toHaveLength(5);
	expect(days()).toHaveLength(28);
	expect(days()[0]).toBe("1");
	expect(screen.getByRole("button", { name: "Monday, February 1, 2021, 0 events" })).toHaveAttribute("tabindex", "0");
});

it("shows short and narrow weekday names under the full name", () => {
	render(grid("2026-12-01", 0));
	const sunday = screen.getAllByRole("columnheader")[0];
	expect(sunday).toHaveAccessibleName("Sunday");
	expect(sunday).toHaveAttribute("scope", "col");
	expect(sunday?.children).toHaveLength(2);
	expect(sunday).toHaveTextContent("SunS");
	expect(screen.getAllByRole("columnheader")[1]).toHaveAccessibleName("Monday");
});

it("keeps short weekday names only in locales where every one is short", () => {
	const { rerender } = render(grid("2026-12-01", 0, "fr-FR"));
	expect(screen.getAllByRole("columnheader")[0]).toHaveTextContent(/^dim\.D$/u);
	rerender(grid("2026-12-01", 0, "hi-IN"));
	const sunday = screen.getAllByRole("columnheader")[0];
	expect(sunday?.children).toHaveLength(1);
	expect(sunday).toHaveTextContent(/^र$/u);
});

const Live = ({ change, dir, start }: { change: (date: string) => void; dir?: string; start: string }) => {
	const [date, setDate] = useState(start);
	return (
		<div dir={dir}>
			<h2 id="title">Month</h2>
			<MonthGrid
				date={date}
				events={(day) =>
					day === "2026-12-10"
						? [
								<li key="a">
									<a href="#a">Launch</a>
								</li>,
							]
						: []
				}
				labelledBy="title"
				labels={labels}
				lang="en-US"
				max={3}
				today="2026-12-10"
				weekStartsOn={dir === "rtl" ? 6 : 1}
				onDateChange={(next) => {
					change(next);
					setDate(next);
				}}
			/>
		</div>
	);
};

const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}, \\d events$`, "u") });

it("moves the selected day with arrows, Home, End and Page keys and keeps focus on it", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(<Live change={change} start="2026-12-10" />);
	await user.tab();
	expect(day("Thursday, December 10, 2026")).toHaveFocus();
	const steps: [string, string][] = [
		["{ArrowRight}", "Friday, December 11, 2026"],
		["{ArrowDown}", "Friday, December 18, 2026"],
		["{ArrowLeft}", "Thursday, December 17, 2026"],
		["{ArrowUp}", "Thursday, December 10, 2026"],
		["{Home}", "Monday, December 7, 2026"],
		["{End}", "Sunday, December 13, 2026"],
		["{PageDown}", "Wednesday, January 13, 2027"],
		["{PageUp}", "Sunday, December 13, 2026"],
		["{Shift>}{PageUp}{/Shift}", "Saturday, December 13, 2025"],
		["{Shift>}{PageDown}{/Shift}", "Sunday, December 13, 2026"],
	];
	for (const [key, name] of steps) {
		await user.keyboard(key);
		expect(day(name)).toHaveFocus();
		expect(day(name).closest("td")).toHaveAttribute("data-selected", "true");
	}
	expect(change.mock.calls.flat()).toEqual([
		"2026-12-11",
		"2026-12-18",
		"2026-12-17",
		"2026-12-10",
		"2026-12-07",
		"2026-12-13",
		"2027-01-13",
		"2026-12-13",
		"2025-12-13",
		"2026-12-13",
	]);
	await user.keyboard("{Enter}a");
	expect(change).toHaveBeenCalledTimes(steps.length + 1);
	expect(change).toHaveBeenLastCalledWith("2026-12-13");
});

it("mirrors left and right in right-to-left layouts and ignores keys from events", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(<Live change={change} dir="rtl" start="2026-12-16" />);
	expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Saturday");
	day("Wednesday, December 16, 2026").focus();
	await user.keyboard("{ArrowRight}");
	expect(day("Tuesday, December 15, 2026")).toHaveFocus();
	await user.keyboard("{ArrowLeft}{ArrowLeft}");
	expect(day("Thursday, December 17, 2026")).toHaveFocus();
	await user.keyboard("{Home}");
	expect(day("Saturday, December 12, 2026")).toHaveFocus();
	await user.keyboard("{ArrowDown}");
	expect(day("Saturday, December 19, 2026")).toHaveFocus();
	await user.keyboard("{ArrowUp}");
	expect(day("Saturday, December 12, 2026")).toHaveFocus();
	screen.getByRole("link", { name: "Launch" }).focus();
	await user.keyboard("{ArrowDown}");
	expect(screen.getByRole("link", { name: "Launch" })).toHaveFocus();
	expect(change).toHaveBeenCalledTimes(6);
});

it("leaves browser and system shortcuts to the browser", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(<Live change={change} start="2026-12-16" />);
	day("Wednesday, December 16, 2026").focus();
	await user.keyboard("{Alt>}{ArrowLeft}{/Alt}{Control>}{Home}{PageDown}{/Control}{Meta>}{ArrowRight}{/Meta}");
	expect(day("Wednesday, December 16, 2026")).toHaveFocus();
	expect(change).not.toHaveBeenCalled();
});

it("leaves focus alone when the caller rejects a move and focus has moved on", async () => {
	const user = userEvent.setup();
	const page = (date: string) => (
		<>
			{grid(date, 1)}
			<button type="button">Elsewhere</button>
		</>
	);
	const { rerender } = render(page("2026-12-10"));
	day("Thursday, December 10, 2026").focus();
	await user.keyboard("{ArrowRight}");
	expect(day("Thursday, December 10, 2026")).toHaveFocus();
	screen.getByRole("button", { name: "Elsewhere" }).focus();
	rerender(page("2026-12-11"));
	expect(screen.getByRole("button", { name: "Elsewhere" })).toHaveFocus();
});

it("forgets a rejected move once another key is pressed or focus moves on", async () => {
	const user = userEvent.setup();
	const { rerender } = render(grid("2026-12-10", 1));
	day("Thursday, December 10, 2026").focus();
	await user.keyboard("{ArrowRight}a");
	rerender(grid("2026-12-11", 1));
	expect(day("Thursday, December 10, 2026")).toHaveFocus();
	day("Friday, December 11, 2026").focus();
	await user.keyboard("{ArrowRight}");
	await user.click(day("Tuesday, December 15, 2026"));
	rerender(grid("2026-12-12", 1));
	expect(day("Tuesday, December 15, 2026")).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	await user.click(document.body);
	rerender(grid("2026-12-16", 1));
	expect(document.body).toHaveFocus();
});

it("keeps focus in the grid when a slow app shows another month after more keys", async () => {
	const user = userEvent.setup();
	const { rerender } = render(grid("2026-12-10", 1));
	day("Thursday, December 10, 2026").focus();
	await user.keyboard("{PageDown}{ArrowRight}");
	rerender(grid("2027-01-10", 1));
	expect(day("Sunday, January 10, 2027")).toHaveFocus();
	await user.click(document.body);
	rerender(grid("2027-03-10", 1));
	expect(document.body).toHaveFocus();
});
