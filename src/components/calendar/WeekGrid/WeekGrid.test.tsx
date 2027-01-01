import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, expect, it, vi } from "vitest";

import EventCalendar from "@/components/calendar/EventCalendar";
import { placeEvents } from "@/shared/calendar/events";
import type { CalendarEvent } from "@/types/calendar";

import WeekGrid from "./WeekGrid";

type Props = ComponentProps<typeof WeekGrid>;

const at = (title: string, start: string, end = start): CalendarEvent => ({
	id: title,
	title,
	start,
	end,
	category: "post",
});

const labels: Props["labels"] = {
	previous: "Previous",
	next: "Next",
	today: "Today",
	categories: "Categories",
	allDay: "All day",
	noEvents: "Nothing planned",
	more: String,
	events: (count) => `${String(count)} events`,
	newEvent: "Plan a post",
};

const week = (events: readonly CalendarEvent[], props: Partial<Props> = {}) => (
	<>
		<h2 id="title">7 – 13 Dec 2026</h2>
		<WeekGrid
			date="2026-12-10"
			entries={placeEvents(events)}
			hours={[8, 18]}
			item={(entry, style) => (
				<li key={entry.event.id} style={style}>
					{entry.event.title}
				</li>
			)}
			labelledBy="title"
			labels={labels}
			lang="en-GB"
			level={3}
			now="2027-01-01T08:00"
			weekStartsOn={1}
			{...props}
		/>
	</>
);

const setup = (events: readonly CalendarEvent[], props?: Partial<Props>) => render(week(events, props));

const column = (name: string) => {
	const heading = screen.getByRole("heading", { name: new RegExp(`^${name}`, "u") });
	const day = heading.closest<HTMLElement>(".baui-week-column");
	return within(day ?? document.body);
};

const place = (title: string, index = 0) => {
	const { style } = screen.getAllByText(title)[index] ?? document.body;
	const [from, length, lane, span] = ["from", "length", "lane", "span"].map((name) =>
		Number(style.getPropertyValue(`--baui-week-${name}`)),
	);
	return { from, length, lane, span };
};

const hourNames = () =>
	[...document.querySelectorAll(".baui-week-grid > [aria-hidden] > div > span")].map((hour) => hour.textContent);

afterEach(() => {
	vi.unstubAllEnvs();
});

it("lists seven days from the first weekday with their names, dates and number of events", () => {
	const { rerender } = setup([at("Launch", "2026-12-10T09:30", "2026-12-10T10:00")]);
	const list = screen.getByRole("list", { name: "7 – 13 Dec 2026" });
	const days = within(list).getAllByRole("heading", { level: 3 });
	expect(days).toHaveLength(7);
	expect(days[0]).toHaveAccessibleName("Monday, 7 December 2026, 0 events");
	expect(days[3]).toHaveAccessibleName("Thursday, 10 December 2026, 1 events");
	expect(days[3]?.querySelector("[aria-hidden]")).toHaveTextContent(/^Thu10$/u);
	expect(column("Monday").getByText("Nothing planned")).toBeVisible();
	expect(column("Thursday").queryByText("Nothing planned")).not.toBeInTheDocument();
	expect(within(list).queryAllByRole("button")).toHaveLength(0);
	rerender(week([], { weekStartsOn: 6, lang: "ar-EG" }));
	expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveAccessibleName("السبت، ٥ ديسمبر ٢٠٢٦ و0 events");
});

it("puts events of a whole day or longer in their own list, above the hours", () => {
	const { rerender } = setup([
		at("Gift week", "2026-12-08", "2026-12-10"),
		at("Trade fair", "2026-12-11T08:00", "2026-12-12T18:00"),
		at("Launch", "2026-12-09T09:30", "2026-12-09T10:00"),
	]);
	const names = ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
	const whole = names.map((name) => column(name).queryByRole("list", { name: "All day" })?.textContent);
	expect(whole).toEqual(["Gift week", "Gift week", undefined, "Trade fair", "Trade fair"]);
	expect(screen.getAllByText("All day")).toHaveLength(1);
	expect(names.map((name) => column(name).queryAllByRole("list").length)).toEqual([1, 2, 0, 1, 1]);
	expect(names.filter((name) => column(name).queryByText("Nothing planned"))).toEqual(["Thursday"]);
	expect(place("Launch")).toEqual({ from: 9.5, length: 0.5, lane: 0, span: 1 });
	expect(hourNames()).toEqual(Array.from({ length: 10 }, (_, hour) => `${String(hour + 8).padStart(2, "0")}:00`));
	rerender(week([at("Launch", "2026-12-09T09:30", "2026-12-09T10:00")]));
	expect(screen.queryByText("All day")).not.toBeInTheDocument();
});

it("shares the width of a day between events that overlap", () => {
	setup([
		at("Launch", "2026-12-10T09:00", "2026-12-10T11:00"),
		at("Call", "2026-12-10T10:00", "2026-12-10T12:00"),
		at("Recap", "2026-12-10T10:30", "2026-12-10T12:00"),
		at("Notes", "2026-12-10T11:00", "2026-12-10T12:00"),
	]);
	expect(place("Launch")).toEqual({ from: 9, length: 2, lane: 0, span: 1 / 3 });
	expect(place("Call")).toEqual({ from: 10, length: 2, lane: 1 / 3, span: 1 / 3 });
	expect(place("Recap")).toEqual({ from: 10.5, length: 1.5, lane: 2 / 3, span: 1 / 3 });
	expect(place("Notes")).toEqual({ from: 11, length: 1, lane: 0, span: 1 / 3 });
});

it("splits an event at midnight and shows the hours that it needs", () => {
	setup([at("Night sync", "2026-12-08T22:15", "2026-12-09T01:30")]);
	expect(place("Night sync")).toEqual({ from: 22.25, length: 1.75, lane: 0, span: 1 });
	expect(place("Night sync", 1)).toEqual({ from: 0, length: 1.5, lane: 0, span: 1 });
	expect(column("Tuesday").getByText("Night sync")).toBeInTheDocument();
	expect(column("Wednesday").getByText("Night sync")).toBeInTheDocument();
	expect(hourNames()).toHaveLength(24);
	expect(document.querySelector(".baui-week-grid")).toHaveStyle({ "--baui-week-first": "0" });
});

it.each(["Europe/Berlin", "America/New_York"])("keeps every day 24 hours long when clocks change in %s", (zone) => {
	vi.stubEnv("TZ", zone);
	const events = [
		at("Berlin", "2026-03-29T01:00", "2026-03-29T04:00"),
		at("After", "2026-03-29T09:00", "2026-03-29T10:00"),
	];
	const { rerender } = setup(events, { date: "2026-03-29" });
	expect(place("Berlin")).toMatchObject({ from: 1, length: 3 });
	expect(place("After")).toMatchObject({ from: 9, length: 1 });
	rerender(week([at("New York", "2026-03-08T01:00", "2026-03-08T04:00")], { date: "2026-03-08" }));
	expect(place("New York")).toMatchObject({ from: 1, length: 3 });
	const names = screen
		.getAllByRole("heading", { level: 3 })
		.map((day) => day.querySelector("div, span")?.textContent);
	expect(new Set(names).size).toBe(7);
});

it("marks the current day and puts the time before the next event", () => {
	const events = [at("Launch", "2026-12-10T09:30", "2026-12-10T10:00"), at("Recap", "2026-12-10T17:00")];
	const { rerender } = setup(events, {
		now: "2026-12-10T20:15",
		labels: { ...labels, now: (time) => `Now, ${time}` },
	});
	const rows = () =>
		column("Thursday")
			.getAllByRole("listitem")
			.map((row) => row.textContent);
	expect(rows()).toEqual(["Launch", "Recap", "Now, 20:15"]);
	expect(screen.getByText("Now, 20:15")).toHaveAttribute("dateTime", "2026-12-10T20:15");
	expect(screen.getByText("Now, 20:15").parentElement).toHaveAttribute("data-outside");
	expect(hourNames().at(-1), "The evening adds no hours").toBe("17:00");
	expect(document.querySelectorAll('[aria-current="date"]')).toHaveLength(1);
	expect(column("Thursday").getByText("10").closest('[aria-current="date"]')).toBeInTheDocument();
	rerender(week(events, { now: "2026-12-10T09:30" }));
	expect(rows()).toEqual(["Launch", "09:30", "Recap"]);
	expect(screen.getByText("09:30").parentElement).not.toHaveAttribute("data-outside");
	rerender(week(events, { now: "2026-12-11T00:00" }));
	expect(rows()).toEqual(["Launch", "Recap"]);
	expect(column("Friday").getByText("00:00")).toHaveAttribute("dateTime", "2026-12-11T00:00");
});

const views = {
	name: "View",
	day: "Day",
	week: "Week",
	month: "Month",
	previousDay: "Previous day",
	nextDay: "Next day",
};

const calendar = (props: Partial<ComponentProps<typeof EventCalendar>>) => (
	<EventCalendar
		categories={[{ id: "post", label: "Post", tone: "blue" }]}
		events={[at("Launch", "2026-12-10T09:30", "2026-12-10T10:00"), at("Gift week", "2026-12-08", "2026-12-10")]}
		labels={labels}
		lang="en-GB"
		now="2026-12-10T08:00"
		{...props}
	/>
);

it("shows a week in the calendar, moves by weeks and opens one of its days", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const show = vi.fn();
	const names = { ...views, previousWeek: "Previous week", nextWeek: "Next week" };
	render(
		calendar({
			defaultView: "week",
			labels: { ...labels, views: names },
			onDateChange: change,
			onViewChange: show,
		}),
	);
	const texts = [...document.querySelectorAll(".baui-week-column .baui-event-text")].map((text) =>
		text.textContent.replaceAll(/\s/gu, ""),
	);
	expect(texts).toEqual(["Giftweek8–9DecPost", "Giftweek8–9DecPost", "Launch09:30–10:00Post"]);
	await user.click(screen.getByRole("button", { name: "Next week" }));
	expect(change).toHaveBeenLastCalledWith("2026-12-17");
	expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/^14\s?–\s?20 Dec 2026$/u);
	await user.click(screen.getByRole("button", { name: "Friday, 18 December 2026, 0 events" }));
	expect(change).toHaveBeenLastCalledWith("2026-12-18");
	expect(show).toHaveBeenLastCalledWith("day");
	expect(screen.getByRole("heading", { level: 2, name: "Fri 18 Dec" })).toBeVisible();
	expect(screen.getByRole("radio", { name: "Day" })).toHaveFocus();
});

it("keeps the dash of a week with its first day, so a long title breaks behind it", () => {
	render(calendar({ defaultDate: "2026-12-31", view: "week" }));
	expect(screen.getByRole("heading", { level: 2 }).textContent).toMatch(/^28 Dec 2026\u00a0–\s3 Jan 2027$/u);
});

it("names a week across two years and keeps its dates plain without a view switch", () => {
	render(calendar({ defaultDate: "2026-12-31", view: "week", hours: [9, 12] }));
	expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent(/^28 Dec 2026\s?–\s?3 Jan 2027$/u);
	expect(screen.queryByRole("button", { name: /31 December/u })).not.toBeInTheDocument();
	expect(hourNames()).toEqual(["09:00", "10:00", "11:00"]);
});
