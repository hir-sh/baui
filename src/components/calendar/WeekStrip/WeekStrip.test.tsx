import { act, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";

import WeekStrip from "./WeekStrip";

const labels = { events: (count: number) => `${String(count)} events` };

const events = [
	{ id: "a", title: "Latte art", start: "2026-12-10T09:00", end: "2026-12-10T10:00", category: "reel" },
	{ id: "b", title: "Launch", start: "2026-12-10T11:00", end: "2026-12-10T12:00", category: "post" },
	{ id: "c", title: "Story", start: "2026-12-10T15:00", end: "2026-12-10T15:30", category: "story" },
	{ id: "d", title: "Gift week", start: "2026-12-07", end: "2026-12-11", category: "campaign" },
];

const day = (name: string) => screen.getByRole("radio", { name: new RegExp(`^${name}, \\d events$`, "u") });

const dots = (radio: HTMLElement) => radio.parentElement?.querySelectorAll("[aria-hidden] > :last-child > span").length;

afterEach(() => {
	vi.useRealTimers();
});

it("names each day with its date and number of events and marks today and the selection", () => {
	const ref = createRef<HTMLFieldSetElement>();
	const change = vi.fn();
	render(
		<WeekStrip
			ref={ref}
			aria-label="This week"
			className="home"
			date="2026-12-09"
			events={events}
			labels={labels}
			lang="en-GB"
			now="2026-12-10T20:50"
			onDateChange={change}
		/>,
	);
	const strip = screen.getByRole("group", { name: "This week" });
	expect(strip).toBe(ref.current);
	expect(strip).toHaveClass("baui-week-strip", "home");
	expect(strip).toHaveAttribute("lang", "en-GB");
	const radios = screen.getAllByRole("radio");
	expect(radios.map((radio) => radio.getAttribute("value"))).toEqual([
		"2026-12-07",
		"2026-12-08",
		"2026-12-09",
		"2026-12-10",
		"2026-12-11",
		"2026-12-12",
		"2026-12-13",
	]);
	const thursday = screen.getByRole("radio", { name: "Thursday, 10 December 2026, 4 events" });
	expect(thursday).toHaveAttribute("aria-current", "date");
	expect(thursday).not.toBeChecked();
	expect(thursday.parentElement).toHaveTextContent(/^Thu10$/u);
	expect(dots(thursday)).toBe(3);
	expect(dots(day("Monday, 7 December 2026"))).toBe(1);
	expect(dots(day("Friday, 11 December 2026"))).toBe(0);
	expect(day("Wednesday, 9 December 2026")).toBeChecked();
	expect(day("Wednesday, 9 December 2026")).not.toHaveAttribute("aria-current");
	expect(new Set(radios.map((radio) => radio.getAttribute("name"))).size).toBe(1);
});

it("gives each dot the tone of its event once it knows the categories", () => {
	const categories = [
		{ id: "campaign", label: "Campaign", tone: "yellow" },
		{ id: "reel", label: "Reel", tone: "lavender" },
	] as const;
	render(
		<WeekStrip
			aria-label="Week"
			categories={categories}
			date="2026-12-09"
			events={events}
			labels={labels}
			lang="en-GB"
		/>,
	);
	const marks = day("Thursday, 10 December 2026").parentElement?.querySelectorAll(
		"[aria-hidden] > :last-child > span",
	);
	const tones = Array.from(marks ?? [], (mark) => mark.getAttribute("data-tone"));
	expect(tones).toEqual(["yellow", "lavender", null]);
});

it("shows every kind of a day before a second dot of the same kind", () => {
	const at = (id: string, category: string) => ({
		id,
		category,
		title: id,
		start: `2026-12-08T0${id}:00`,
		end: `2026-12-08T0${id}:30`,
	});
	render(
		<WeekStrip
			aria-label="Week"
			categories={[
				{ id: "shift", label: "Shift", tone: "mint" },
				{ id: "visit", label: "Visit", tone: "blue" },
			]}
			date="2026-12-09"
			events={[at("1", "shift"), at("2", "shift"), at("3", "shift"), at("4", "visit")]}
			labels={labels}
			lang="en-GB"
		/>,
	);
	const marks = day("Tuesday, 8 December 2026").parentElement?.querySelectorAll("[aria-hidden] > :last-child > span");
	expect(Array.from(marks ?? [], (mark) => mark.getAttribute("data-tone"))).toEqual(["mint", "blue", "mint"]);
});

it("selects a tapped day and follows the controlled date", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const strip = (date: string) => (
		<WeekStrip aria-label="Week" date={date} labels={labels} lang="en-GB" now="2026-12-10" onDateChange={change} />
	);
	const { rerender } = render(strip("2026-12-10"));
	await user.click(day("Saturday, 12 December 2026"));
	expect(change).toHaveBeenCalledWith("2026-12-12");
	expect(day("Thursday, 10 December 2026")).toBeChecked();
	rerender(strip("2026-12-25"));
	expect(day("Friday, 25 December 2026")).toBeChecked();
	expect(screen.getAllByRole("radio")[0]).toHaveAttribute("value", "2026-12-21");
});

it("moves by day with arrows, to the week ends with Home and End and by week with Page keys", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(<WeekStrip aria-label="Week" defaultDate="2026-12-10" labels={labels} lang="en-GB" onDateChange={change} />);
	await user.tab();
	const steps: [string, string][] = [
		["{ArrowRight}", "Friday, 11 December 2026"],
		["{ArrowLeft}", "Thursday, 10 December 2026"],
		["{ArrowDown}", "Friday, 11 December 2026"],
		["{ArrowUp}", "Thursday, 10 December 2026"],
		["{End}", "Sunday, 13 December 2026"],
		["{ArrowRight}", "Monday, 14 December 2026"],
		["{ArrowLeft}", "Sunday, 13 December 2026"],
		["{Home}", "Monday, 7 December 2026"],
		["{PageDown}", "Monday, 14 December 2026"],
		["{PageUp}", "Monday, 7 December 2026"],
		["{ArrowUp}", "Sunday, 6 December 2026"],
	];
	for (const [key, name] of steps) {
		await user.keyboard(key);
		expect(day(name)).toHaveFocus();
		expect(day(name)).toBeChecked();
	}
	expect(change).toHaveBeenCalledTimes(steps.length);
	// Browser and system shortcuts keep their default action.
	for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
		expect(fireEvent.keyDown(day("Sunday, 6 December 2026"), { key: "ArrowRight", [modifier]: true })).toBe(true);
	}
	await user.keyboard("{Enter}a");
	expect(change).toHaveBeenCalledTimes(steps.length);
});

it("keeps focus on the checked day until the caller accepts a key move", async () => {
	const user = userEvent.setup();
	const strip = (date: string) => (
		<WeekStrip aria-label="Week" date={date} labels={labels} lang="en-GB" onDateChange={vi.fn()} />
	);
	const { rerender } = render(strip("2026-12-10"));
	day("Thursday, 10 December 2026").focus();
	await user.keyboard("{ArrowRight}");
	expect(day("Thursday, 10 December 2026")).toHaveFocus();
	expect(day("Thursday, 10 December 2026")).toBeChecked();
	rerender(strip("2026-12-11"));
	expect(day("Friday, 11 December 2026")).toHaveFocus();
	await user.keyboard("{End}");
	rerender(strip("2026-12-13"));
	expect(day("Sunday, 13 December 2026")).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	rerender(strip("2026-12-14"));
	expect(day("Monday, 14 December 2026")).toHaveFocus();
	expect(screen.getAllByRole("radio")[0]).toHaveAttribute("value", "2026-12-14");
	// A rejected move is forgotten once another key is pressed or focus moves on.
	await user.keyboard("{ArrowRight}a");
	rerender(strip("2026-12-15"));
	expect(day("Monday, 14 December 2026")).toHaveFocus();
	await user.keyboard("{PageDown}");
	await user.click(document.body);
	rerender(strip("2026-12-21"));
	expect(day("Monday, 21 December 2026")).toBeChecked();
	expect(document.body).toHaveFocus();
});

it("mirrors left and right in right-to-left layouts and starts the week on the given day", async () => {
	const user = userEvent.setup();
	render(
		<div dir="rtl">
			<WeekStrip aria-label="Week" defaultDate="2026-12-10" labels={labels} lang="en-GB" weekStartsOn={6} />
		</div>,
	);
	expect(screen.getAllByRole("radio")[0]).toHaveAttribute("value", "2026-12-05");
	day("Thursday, 10 December 2026").focus();
	await user.keyboard("{ArrowLeft}");
	expect(day("Friday, 11 December 2026")).toHaveFocus();
	await user.keyboard("{ArrowLeft}");
	expect(day("Saturday, 12 December 2026")).toHaveFocus();
	expect(screen.getAllByRole("radio")[0]).toHaveAttribute("value", "2026-12-12");
	await user.keyboard("{ArrowRight}");
	expect(day("Friday, 11 December 2026")).toHaveFocus();
});

it("starts on the device date without a date or clock", () => {
	vi.useFakeTimers({ now: new Date(2027, 2, 3, 9, 30), toFake: ["Date"] });
	act(() => {
		render(<WeekStrip aria-label="Woche" labels={labels} lang="de-DE" weekStartsOn={0} />);
	});
	const today = day("Mittwoch, 3. März 2027");
	expect(today).toBeChecked();
	expect(today).toHaveAttribute("aria-current", "date");
	expect(screen.getAllByRole("radio")[0]).toHaveAttribute("value", "2027-02-28");
});

it("steps a week with buttons once both have a name, and tells the reached day", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const props = { "aria-label": "Week", lang: "en-GB", onDateChange: change };
	const { rerender } = render(
		<WeekStrip {...props} defaultDate="2026-12-10" labels={{ ...labels, nextWeek: "Next week" }} />,
	);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	expect(screen.queryByRole("status")).not.toBeInTheDocument();
	const named = { ...labels, nextWeek: "Next week", previousWeek: "Previous week" };
	rerender(<WeekStrip {...props} defaultDate="2026-12-10" labels={named} />);
	expect(screen.getByRole("status")).toBeEmptyDOMElement();
	const next = screen.getByRole("button", { name: "Next week" });
	const previous = screen.getByRole("button", { name: "Previous week" });
	expect(next.querySelector("[data-toward]")).toHaveAttribute("data-toward", "end");
	expect(previous.querySelector("[data-toward]")).toHaveAttribute("data-toward", "start");
	await user.click(next);
	expect(change).toHaveBeenLastCalledWith("2026-12-17");
	expect(day("Thursday, 17 December 2026")).toBeChecked();
	expect(next).toHaveFocus();
	expect(screen.getByRole("status")).toHaveTextContent(/^Thursday, 17 December 2026$/u);
	await user.click(previous);
	expect(change).toHaveBeenLastCalledWith("2026-12-10");
	expect(day("Thursday, 10 December 2026")).toBeChecked();
});
