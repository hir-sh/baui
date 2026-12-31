import { act, cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import EventCalendar from "./EventCalendar";

type Props = ComponentProps<typeof EventCalendar>;

const categories: Props["categories"] = [
	{ id: "post", label: "Post", tone: "blue", icon: <svg data-testid="post-icon" /> },
	{ id: "reel", label: "Reel", tone: "peach" },
];

const labels: Props["labels"] = {
	previous: "Previous month",
	next: "Next month",
	today: "Today",
	categories: "Show categories",
	allDay: "All day",
	noEvents: "Nothing planned",
	more: (count) => `+${String(count)} more`,
	events: (count) => `${String(count)} events`,
	newEvent: "Plan a post",
};

const events: Props["events"] = [
	{ id: "reel", title: "Latte art", start: "2026-12-10T15:00", end: "2026-12-10T15:30", category: "reel" },
	{ id: "launch", title: "Launch", start: "2026-12-10T09:30", end: "2026-12-10T10:00", category: "post" },
	{ id: "week", title: "Gift week", start: "2026-12-07", end: "2026-12-11", category: "post", waiting: "Your OK" },
	{ id: "note", title: "Shipping note", start: "2026-12-10T12:00", end: "2026-12-10T12:00", category: "post" },
	{ id: "eve", title: "Christmas Eve", start: "2026-12-24", end: "2026-12-24", category: "post" },
	{ id: "short", title: "Quick story", start: "2026-12-18T22:00", end: "2026-12-18T22:15", category: "reel" },
	{ id: "sync", title: "Night sync", start: "2026-12-18T22:00", end: "2026-12-19T02:00", category: "agent" },
];

const setup = (props: Partial<Props> = {}) =>
	render(
		<EventCalendar
			categories={categories}
			eventHref={(event) => `#${event.id}`}
			events={events}
			labels={labels}
			lang="en-US"
			now="2026-12-10T08:00"
			{...props}
		/>,
	);

// Intl puts thin and narrow no-break spaces around time ranges.
const plain = (text: string | null) => text?.replace(/[\u2009\u202f]/gu, " ");
const named = (text: string) => (name: string) => plain(name) === text;
const seen = (item: Element | undefined) => plain(item?.querySelector("[aria-hidden]")?.textContent ?? "");
const day = (name: string) => screen.getByRole("button", { name: new RegExp(`^${name}, \\d+ events$`, "u") });
const cellOf = (name: string) => within(day(name).closest("td") ?? document.body);
const listOf = (name: string) =>
	within(document.getElementById(day(name).getAttribute("popovertarget") ?? "") ?? document.body);

it("names the month grid, its weekdays and each day with the date and number of events", () => {
	const ref = createRef<HTMLElement>();
	setup({ ref, className: "planner", "aria-describedby": "hint" });
	const region = screen.getByRole("region", { name: "December 2026" });
	expect(region).toBe(ref.current);
	expect(region).toHaveClass("baui-panel", "baui-event-calendar", "planner");
	expect(region).toHaveAttribute("lang", "en-US");
	expect(region).toHaveAttribute("aria-describedby", "hint");
	expect(region).not.toHaveAttribute("categories");
	expect(screen.getByRole("heading", { level: 2, name: "December 2026" })).toHaveAttribute("aria-live", "polite");
	const grid = screen.getByRole("table", { name: "December 2026" });
	const headers = within(grid).getAllByRole("columnheader");
	expect(headers).toHaveLength(7);
	expect(headers[0]).toHaveAccessibleName("Monday");
	expect(within(grid).getAllByRole("cell")).toHaveLength(35);
	const today = screen.getByRole("button", { name: "Thursday, December 10, 2026, 4 events" });
	expect(today).toHaveAttribute("aria-current", "date");
	expect(today).toHaveAttribute("tabindex", "0");
	expect(today).toHaveTextContent(/^10$/u);
	expect(today.closest("td")).toHaveAttribute("data-selected", "true");
	const outside = screen.getByRole("button", { name: "Monday, November 30, 2026, 0 events" });
	expect(outside).toHaveAttribute("tabindex", "-1");
	expect(outside).not.toHaveAttribute("aria-current");
	expect(outside.closest("td")).toHaveAttribute("data-outside", "true");
	expect(outside.closest("td")).toHaveAttribute("data-selected", "false");
	expect(day("Thursday, December 24, 2026").closest("td")).toHaveAttribute("data-outside", "false");
});

it("shows a full day's first events with an overflow control and lists them all in its popover", () => {
	setup();
	const cell = cellOf("Thursday, December 10, 2026");
	const chips = cell.getAllByRole("listitem").filter((item) => item.dataset["variant"] === "chip");
	expect(chips.map(seen)).toEqual(["Gift week", "Launch"]);
	expect(chips[0]).toHaveAttribute("data-tone", "blue");
	const more = cell.getByRole("button", { name: "+2 more" });
	expect(more).toHaveAttribute("tabindex", "-1");
	expect(day("Thursday, December 10, 2026")).toHaveAttribute("popovertarget", more.getAttribute("popovertarget"));
	const list = listOf("Thursday, December 10, 2026");
	expect(list.getByRole("heading", { hidden: true, level: 3 })).toHaveTextContent("Thursday, December 10, 2026");
	const rows = list.getAllByRole("listitem", { hidden: true });
	expect(rows.map(seen)).toEqual([
		"Gift weekDec 7 – 10PostYour OK",
		"Launch9:30 – 10:00 AMPost",
		"Shipping note12:00 PMPost",
		"Latte art3:00 – 3:30 PMReel",
	]);
	expect(within(rows[0] ?? document.body).getByTestId("post-icon")).toBeInTheDocument();
});

it("counts the overflow control as a row and keeps days within the limit whole", () => {
	setup({ maxEventsPerDay: 5 });
	const cell = cellOf("Thursday, December 10, 2026");
	expect(cell.queryByRole("button", { name: /more/u })).not.toBeInTheDocument();
	expect(cell.getAllByRole("listitem").filter((item) => item.dataset["variant"] === "chip")).toHaveLength(4);
	expect(cellOf("Thursday, December 24, 2026").getAllByRole("listitem").map(seen)).toEqual(["Christmas Eve"]);
	const eve = listOf("Thursday, December 24, 2026").getAllByRole("listitem", { hidden: true });
	expect(eve.map(seen)).toEqual(["Christmas EveAll dayPost"]);
	expect(listOf("Friday, December 25, 2026").getByText("Nothing planned")).toBeInTheDocument();
	cleanup();
	setup({ maxEventsPerDay: 1 });
	expect(screen.getByRole("button", { name: "+3 more" })).toBeInTheDocument();
});

it("puts longer events first at the same time and names events without a known category", () => {
	setup();
	const list = listOf("Friday, December 18, 2026");
	const rows = list.getAllByRole("link", { hidden: true });
	expect(rows[0]).toBe(
		list.getByRole("link", { hidden: true, name: named("Night sync, Dec 18, 10:00 PM – Dec 19, 2:00 AM") }),
	);
	expect(rows[1]).toBe(list.getByRole("link", { hidden: true, name: named("Quick story, 10:00 – 10:15 PM, Reel") }));
	expect(rows[0]?.closest("li")).not.toHaveAttribute("data-tone");
	expect(day("Saturday, December 19, 2026")).toHaveAccessibleName("Saturday, December 19, 2026, 1 events");
});

it("renders events as links, buttons or plain text", async () => {
	const user = userEvent.setup();
	const select = vi.fn();
	const { rerender } = setup({ eventHref: (event) => (event.id === "eve" ? undefined : `/posts/${event.id}`) });
	const launch = screen.getAllByRole("link", { hidden: true, name: named("Launch, 9:30 – 10:00 AM, Post") });
	expect(launch[0]).toHaveAttribute("href", "/posts/launch");
	expect(launch[0]).toHaveAttribute("tabindex", "-1");
	expect(launch[1]).not.toHaveAttribute("tabindex");
	expect(screen.queryByRole("link", { name: /Christmas Eve/u })).not.toBeInTheDocument();
	const props = { categories, events, labels, lang: "en-US", now: "2026-12-10T08:00" };
	rerender(<EventCalendar {...props} onEventSelect={select} />);
	await user.click(screen.getByRole("button", { name: named("Launch, 9:30 – 10:00 AM, Post") }));
	expect(select).toHaveBeenCalledExactlyOnceWith(events[1]);
	rerender(<EventCalendar {...props} />);
	expect(screen.queryAllByRole("link")).toHaveLength(0);
	expect(screen.queryAllByRole("button", { name: /Launch/u })).toHaveLength(0);
	expect(screen.getAllByText("Launch", { selector: "span" })[0]?.closest("[aria-hidden]")).toBeInTheDocument();
	const week = named("Gift week, Dec 7 – 10, Post, Your OK");
	const hidden = screen.getAllByText((_, node) => week(node?.textContent ?? ""), { selector: ".baui-sr" });
	expect(hidden).toHaveLength(8);
});

it("pages with the toolbar, returns to today and clamps to shorter months", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	setup({ defaultDate: "2027-01-31", onDateChange: change, actions: <a href="#all">All posts</a> });
	expect(screen.getByRole("link", { name: "All posts" }).closest("header")).toHaveClass("baui-calendar-toolbar");
	await user.click(screen.getByRole("button", { name: "Next month" }));
	expect(screen.getByRole("heading", { name: "February 2027" })).toBeInTheDocument();
	expect(change).toHaveBeenLastCalledWith("2027-02-28");
	await user.click(screen.getByRole("button", { name: "Previous month" }));
	expect(change).toHaveBeenLastCalledWith("2027-01-28");
	await user.click(screen.getByRole("button", { name: "Today" }));
	expect(change).toHaveBeenLastCalledWith("2026-12-10");
	expect(screen.getByRole("heading", { name: "December 2026" })).toBeInTheDocument();
	await user.click(day("Friday, January 1, 2027"));
	expect(screen.getByRole("heading", { name: "January 2027" })).toBeInTheDocument();
});

it("follows a controlled date and reports clicks without changing it", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	setup({ date: "2026-11-05", headingLevel: 1, onDateChange: change });
	expect(screen.getByRole("heading", { level: 1, name: "November 2026" })).toBeInTheDocument();
	expect(listOf("Thursday, November 5, 2026").getByRole("heading", { hidden: true, level: 2 })).toBeInTheDocument();
	await user.click(day("Friday, November 20, 2026"));
	expect(change).toHaveBeenCalledWith("2026-11-20");
	expect(day("Thursday, November 5, 2026").closest("td")).toHaveAttribute("data-selected", "true");
	day("Thursday, November 5, 2026").focus();
	await user.keyboard("{ArrowRight}");
	expect(day("Thursday, November 5, 2026")).toHaveFocus();
});

it("hides and shows categories from the legend, controlled or not", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const { rerender } = setup({ defaultHiddenCategories: ["reel"], onHiddenCategoriesChange: change });
	const legend = screen.getByRole("group", { name: "Show categories" });
	const post = within(legend).getByRole("checkbox", { name: "Post" });
	const reel = within(legend).getByRole("checkbox", { name: "Reel" });
	expect(within(legend).getByTestId("post-icon")).toBeInTheDocument();
	expect(reel).not.toBeChecked();
	expect(day("Thursday, December 10, 2026")).toHaveAccessibleName("Thursday, December 10, 2026, 3 events");
	await user.click(post);
	expect(change).toHaveBeenLastCalledWith(["reel", "post"]);
	expect(day("Thursday, December 10, 2026")).toHaveAccessibleName("Thursday, December 10, 2026, 0 events");
	await user.click(reel);
	expect(change).toHaveBeenLastCalledWith(["post"]);
	expect(screen.getAllByRole("listitem").some((item) => seen(item) === "Latte art")).toBe(true);
	rerender(<EventCalendar categories={categories} events={events} hiddenCategories={[]} labels={labels} lang="en" />);
	expect(screen.getByRole("checkbox", { name: "Reel" })).toBeChecked();
	await user.click(screen.getByRole("checkbox", { name: "Reel" }));
	expect(screen.getByRole("checkbox", { name: "Reel" })).toBeChecked();
});

it("starts with every category", async () => {
	const change = vi.fn();
	setup({ onHiddenCategoriesChange: change });
	await userEvent.click(screen.getByRole("checkbox", { name: "Reel" }));
	expect(change).toHaveBeenCalledWith(["reel"]);
});

it("creates an all-day slot from a day list", async () => {
	const user = userEvent.setup();
	const slot = vi.fn();
	setup({ onSlotSelect: slot });
	expect(screen.getAllByRole("button", { hidden: true, name: "Plan a post" })).toHaveLength(35);
	await user.click(listOf("Thursday, December 24, 2026").getByRole("button", { hidden: true, name: "Plan a post" }));
	expect(slot).toHaveBeenCalledExactlyOnceWith({ start: "2026-12-24", end: "2026-12-25", allDay: true });
});

it("starts on the device's wall-clock date and localizes the grid", () => {
	// One hour east of UTC, so the device clock already reads 4 March.
	const offset = vi.spyOn(Date.prototype, "getTimezoneOffset").mockReturnValue(-60);
	vi.useFakeTimers({ now: Date.UTC(2027, 2, 3, 23, 30), toFake: ["Date"] });
	act(() => {
		render(<EventCalendar categories={[]} events={[]} labels={labels} lang="de-DE" weekStartsOn={0} />);
	});
	vi.useRealTimers();
	offset.mockRestore();
	expect(screen.getByRole("heading", { name: "März 2027" })).toBeInTheDocument();
	expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sonntag");
	const today = screen.getByRole("button", { name: "Donnerstag, 4. März 2027, 0 events" });
	expect(today).toHaveAttribute("aria-current", "date");
	expect(screen.getAllByRole("cell")).toHaveLength(35);
});

it.each(["2026-02-30", "2026-12-10T25:00", "2026-12-10T10:15:30.000", "2026-12", "10.12.2026"])(
	"rejects the invalid date %s",
	(value) => {
		expect(() =>
			renderToStaticMarkup(<EventCalendar categories={[]} date={value} events={[]} labels={labels} lang="en" />),
		).toThrow(`Calendar dates use YYYY-MM-DD or YYYY-MM-DDTHH:mm, not ${value}`);
	},
);
