import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import { dateFormat, timeFormat } from "@/shared/calendar/dates";
import { placeEvents } from "@/shared/calendar/events";
import { lanesOf } from "@/shared/calendar/lanes";

import WeekDay from "./WeekDay";

type Props = ComponentProps<typeof WeekDay>;

const at = (title: string, start: string, end: string) => ({ id: title, title, start, end, category: "post" });

const labels: Props["labels"] = {
	allDay: "All day",
	noEvents: "Nothing planned",
	events: (count) => `${String(count)} events`,
	newEvent: "Plan a post",
	now: (time) => `Now, ${time}`,
};

const friday = "2026-12-11";

const day = (props: Partial<Props> = {}) => (
	<ol>
		<WeekDay
			day={friday}
			format={{
				date: dateFormat("en-GB", { day: "numeric" }),
				full: dateFormat("en-GB", { dateStyle: "full" }),
				time: timeFormat("en-GB"),
				weekday: dateFormat("en-GB", { weekday: "short" }),
			}}
			hour={undefined}
			hours={[8, 9, 10, 23]}
			item={(entry, style) => (
				<li key={entry.event.id} style={style}>
					{entry.event.title}
				</li>
			)}
			labels={labels}
			lang="en-GB"
			level={3}
			now="2026-12-11T09:15"
			spots={[]}
			whole={[]}
			{...props}
		/>
	</ol>
);

const free = () => screen.getByRole("button", { name: "Plan a post, Friday, 11 December 2026" });

it("opens the day from its date", async () => {
	const open = vi.fn();
	render(day({ onOpen: open }));
	const date = screen.getByRole("button", { name: "Friday, 11 December 2026, 0 events" });
	expect(screen.getByRole("heading", { level: 3 })).toContainElement(date);
	expect(date).not.toHaveAttribute("aria-current");
	await userEvent.setup().click(date);
	expect(open).toHaveBeenCalledExactlyOnceWith(friday, date);
});

it("creates an event in the pressed hour, or on the whole day from the keyboard", async () => {
	const user = userEvent.setup();
	const slot = vi.fn();
	render(day({ onSlotSelect: slot }));
	const boxes = free().querySelectorAll("span:empty");
	expect(boxes).toHaveLength(4);
	await user.click(boxes[2] ?? free());
	expect(slot).toHaveBeenLastCalledWith({ start: `${friday}T10:00`, end: `${friday}T11:00`, allDay: false });
	await user.click(boxes[3] ?? free());
	expect(slot).toHaveBeenLastCalledWith({ start: `${friday}T23:00`, end: "2026-12-12T00:00", allDay: false });
	free().focus();
	await user.keyboard("{Enter}");
	expect(slot).toHaveBeenLastCalledWith({ start: friday, end: "2026-12-12", allDay: true });
});

it("needs both the text and the handler to offer new events", () => {
	const { rerender } = render(day({ labels: { ...labels, newEvent: undefined }, onSlotSelect: vi.fn() }));
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
	rerender(day());
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

it("lists whole days first, then the hours with the current time, and the button for a new event last", () => {
	const events = placeEvents([
		at("Launch", `${friday}T09:00`, `${friday}T10:00`),
		at("Recap", `${friday}T10:30`, `${friday}T11:00`),
	]);
	const whole = placeEvents([at("Gift week", "2026-12-08", "2026-12-12")]);
	render(day({ hour: 9.25, spots: lanesOf(events, friday), whole, onOpen: vi.fn(), onSlotSelect: vi.fn() }));
	const column = document.querySelector<HTMLElement>(".baui-week-column") ?? document.body;
	const rows = within(column).getAllByRole("listitem");
	expect(rows.map((row) => row.textContent)).toEqual(["Gift week", "Launch", "Now, 09:15", "Recap"]);
	expect(within(column).getByRole("list", { name: "All day" })).toHaveTextContent("Gift week");
	expect(screen.queryByText("Nothing planned")).not.toBeInTheDocument();
	expect(rows[2]).toHaveStyle({ "--baui-week-from": "9.25" });
	const date = screen.getByRole("button", { name: "Friday, 11 December 2026, 3 events" });
	expect(date).toHaveAttribute("aria-current", "date");
	expect(within(column).getAllByRole("button")).toEqual([date, free()]);
});
