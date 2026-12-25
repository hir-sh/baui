import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import EventCalendar from "@/components/calendar/EventCalendar";
import { eventsOn, placeEvents } from "@/shared/calendar/events";
import type { CalendarEvent } from "@/types/calendar";

import DayTimeline from "./DayTimeline";

const at = (id: string, start: string, end = start): CalendarEvent => ({ id, title: id, start, end, category: "post" });

const plan = [
	at("Night sync", "2026-12-09T22:00", "2026-12-10T01:00"),
	at("Gift week", "2026-12-07", "2026-12-12"),
	at("Launch", "2026-12-10T11:30", "2026-12-10T12:00"),
	at("Story", "2026-12-10T11:30"),
	at("Recap", "2026-12-10T21:00"),
];

const timeline = (now?: string, labels = {}) =>
	render(
		<DayTimeline
			day="2026-12-10"
			entries={eventsOn(placeEvents(plan), "2026-12-10")}
			item={(entry) => <li key={entry.event.id}>{entry.event.title}</li>}
			labels={{ allDay: "All day", noEvents: "Nothing planned", ...labels }}
			lang="en-GB"
			now={now}
		/>,
	);

const rows = () => [...document.querySelectorAll(".baui-day-timeline > ol > li")];

it("groups events by start time with all-day events first and earlier events at midnight", () => {
	timeline();
	expect(rows().map((row) => row.textContent)).toEqual([
		"All dayGift week",
		"00:00Night sync",
		"11:30LaunchStory",
		"21:00Recap",
	]);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	expect(screen.queryByText("Nothing planned")).not.toBeInTheDocument();
});

it("draws the current time before the next later slot or after the last one", () => {
	const { unmount } = timeline("2026-12-10T20:50", { now: (time: string) => `Now, ${time}` });
	expect(rows().map((row) => row.textContent)).toEqual([
		"All dayGift week",
		"00:00Night sync",
		"11:30LaunchStory",
		"Now, 20:50",
		"21:00Recap",
	]);
	expect(screen.getByText("Now, 20:50")).toHaveAttribute("dateTime", "2026-12-10T20:50");
	unmount();
	const { unmount: next } = timeline("2026-12-10T11:30");
	expect(
		rows()
			.map((row) => row.textContent)
			.slice(2),
	).toEqual(["11:30LaunchStory", "11:30", "21:00Recap"]);
	next();
	timeline("2026-12-10T23:10");
	expect(rows().at(-1)).toHaveTextContent(/^23:10$/u);
});

it("puts the current time first when every event is later", () => {
	render(
		<DayTimeline
			day="2026-12-10"
			entries={eventsOn(placeEvents([at("Launch", "2026-12-10T11:30")]), "2026-12-10")}
			item={(entry) => <li key={entry.event.id}>{entry.event.title}</li>}
			labels={{ allDay: "All day", noEvents: "Nothing planned" }}
			lang="en-GB"
			now="2026-12-10T08:00"
		/>,
	);
	expect(rows().map((row) => row.textContent)).toEqual(["08:00", "11:30Launch"]);
});

it.each([
	["en-US", ["9:30 AMLaunch", "1:00 PMRecap"]],
	["de-DE", ["09:30Launch", "13:00Recap"]],
	["ar-EG", ["٩:٣٠ صLaunch", "١:٠٠ مRecap"]],
])("writes the hour with a leading zero only where the locale does: %s", (lang, texts) => {
	render(
		<DayTimeline
			day="2026-12-10"
			entries={eventsOn(
				placeEvents([at("Launch", "2026-12-10T09:30"), at("Recap", "2026-12-10T13:00")]),
				"2026-12-10",
			)}
			item={(entry) => <li key={entry.event.id}>{entry.event.title}</li>}
			labels={{ allDay: "All day", noEvents: "Nothing planned" }}
			lang={lang}
		/>,
	);
	expect(rows().map((row) => row.textContent)).toEqual(texts);
});

it("offers to plan an event only with both its text and its handler, and adds no empty list", () => {
	const empty = { day: "2026-12-11", entries: [], item: () => null, lang: "en-GB" };
	const { rerender } = render(
		<DayTimeline {...empty} labels={{ allDay: "All day", noEvents: "Nothing planned", newEvent: "Plan a post" }} />,
	);
	expect(screen.queryByRole("list")).not.toBeInTheDocument();
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	rerender(<DayTimeline {...empty} labels={{ allDay: "All day", noEvents: "Nothing planned" }} onCreate={vi.fn()} />);
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("says when a day is empty, keeps the current time and offers to plan an event", async () => {
	const create = vi.fn();
	render(
		<DayTimeline
			day="2026-12-11"
			entries={[]}
			item={() => null}
			labels={{ allDay: "All day", noEvents: "Nothing planned", newEvent: "Plan a post" }}
			lang="en-GB"
			now="2026-12-11T08:00"
			onCreate={create}
		/>,
	);
	expect(screen.getByText("Nothing planned")).toBeVisible();
	expect(rows().map((row) => row.textContent)).toEqual(["08:00"]);
	await userEvent.setup().click(screen.getByRole("button", { name: "Plan a post" }));
	expect(create).toHaveBeenCalledOnce();
});

it("shows a calendar day as cards under a week strip and steps one day at a time", async () => {
	const user = userEvent.setup();
	const slot = vi.fn();
	const change = vi.fn();
	render(
		<EventCalendar
			categories={[{ id: "post", label: "Post", tone: "blue" }]}
			defaultDate="2026-12-10"
			events={plan}
			labels={{
				previous: "Previous",
				next: "Next",
				today: "Today",
				categories: "Show categories",
				allDay: "All day",
				noEvents: "Nothing planned",
				more: (count) => `+${String(count)}`,
				events: (count) => `${String(count)} events`,
				newEvent: "Plan a post",
				views: { name: "View", day: "Day", month: "Month", previousDay: "Previous day", nextDay: "Next day" },
			}}
			lang="en-GB"
			now="2026-12-10T20:50:30"
			onSlotSelect={slot}
			onViewChange={change}
		/>,
	);
	await user.click(screen.getByRole("radio", { name: "Day" }));
	expect(change).toHaveBeenCalledWith("day");
	expect(screen.getByRole("heading", { name: "Thu 10 Dec" })).toBeVisible();
	expect(screen.getByRole("group", { name: "Thu 10 Dec" })).toContainElement(
		screen.getByRole("radio", { name: "Thursday, 10 December 2026, 5 events" }),
	);
	expect(document.querySelectorAll(".baui-event[data-variant=card]")).toHaveLength(5);
	expect(screen.getByText("20:50")).toHaveAttribute("dateTime", "2026-12-10T20:50:30");
	await user.click(screen.getByRole("button", { name: "Next day" }));
	expect(screen.getByRole("heading", { name: "Fri 11 Dec" })).toBeVisible();
	expect(screen.queryByText("20:50")).not.toBeInTheDocument();
	await user.click(screen.getByRole("button", { name: "Plan a post" }));
	expect(slot).toHaveBeenCalledWith({ start: "2026-12-11", end: "2026-12-12", allDay: true });
	await user.click(screen.getByRole("radio", { name: "Month" }));
	expect(screen.getByRole("heading", { name: "December 2026" })).toBeVisible();
});
