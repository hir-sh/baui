import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import CalendarToolbar from "./CalendarToolbar";

it("moves back, to today and forward and keeps caller actions after the buttons", async () => {
	const user = userEvent.setup();
	const move = vi.fn();
	render(
		<CalendarToolbar
			labels={{ previous: "Previous month", next: "Next month", today: "Today" }}
			level={3}
			title="December 2026"
			titleId="title"
			view="month"
			onMove={move}
			onViewChange={vi.fn()}
		>
			<a href="#all">All posts</a>
		</CalendarToolbar>,
	);
	expect(screen.getByRole("heading", { level: 3, name: "December 2026" })).toHaveAttribute("id", "title");
	await user.click(screen.getByRole("button", { name: "Previous month" }));
	await user.click(screen.getByRole("button", { name: "Today" }));
	await user.click(screen.getByRole("button", { name: "Next month" }));
	expect(move.mock.calls).toEqual([[-1], [0], [1]]);
	const controls = screen.getAllByRole("button").concat(screen.getByRole("link"));
	expect(controls.map((control) => control.textContent || control.getAttribute("aria-label"))).toEqual([
		"Today",
		"Previous month",
		"Next month",
		"All posts",
	]);
});

const viewLabels = {
	previous: "Previous month",
	next: "Next month",
	today: "Today",
	views: { name: "View", day: "Day", month: "Month", previousDay: "Previous day", nextDay: "Next day" },
};

const switcher = (view: "day" | "month", change: () => void) => (
	<CalendarToolbar
		labels={viewLabels}
		level={2}
		title="Thu 10 Dec"
		titleId="title"
		view={view}
		onMove={vi.fn()}
		onViewChange={change}
	/>
);

it("switches views with radios named by the labels and names the steps for the view", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const { rerender } = render(switcher("day", change));
	const views = screen.getByRole("group", { name: "View" });
	expect(screen.getByRole("radio", { name: "Day" })).toBeChecked();
	expect(screen.getByRole("button", { name: "Previous day" })).toBeVisible();
	expect(screen.getByRole("button", { name: "Next day" })).toBeVisible();
	await user.click(screen.getByRole("radio", { name: "Month" }));
	expect(change).toHaveBeenCalledWith("month");
	expect(views).toContainElement(screen.getByRole("radio", { name: "Day" }));
	rerender(switcher("month", change));
	expect(screen.getByRole("button", { name: "Previous month" })).toBeVisible();
	expect(screen.getByRole("radio", { name: "Month" })).toBeChecked();
	await user.click(screen.getByRole("radio", { name: "Day" }));
	expect(change).toHaveBeenLastCalledWith("day");
});

it("offers the week only when it has a name, and falls back to the general step names", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const toolbar = (views: object) => (
		<CalendarToolbar
			labels={{ ...viewLabels, views: { ...viewLabels.views, week: "Week", ...views } }}
			level={2}
			title="7 – 13 Dec 2026"
			titleId="title"
			view="week"
			onMove={vi.fn()}
			onViewChange={change}
		/>
	);
	const { rerender } = render(switcher("month", change));
	expect(screen.queryByRole("radio", { name: "Week" })).not.toBeInTheDocument();
	await user.click(screen.getByRole("radio", { name: "Day" }));
	rerender(toolbar({ previousWeek: "Previous week", nextWeek: "Next week" }));
	const options = screen.getAllByRole("radio").map((radio) => radio.closest("label")?.textContent);
	expect(options).toEqual(["Day", "Week", "Month"]);
	expect(screen.getByRole("radio", { name: "Week" })).toBeChecked();
	expect(screen.getByRole("button", { name: "Previous week" })).toBeVisible();
	expect(screen.getByRole("button", { name: "Next week" })).toBeVisible();
	rerender(toolbar({}));
	expect(screen.getByRole("button", { name: "Previous month" })).toBeVisible();
	expect(screen.getByRole("button", { name: "Next month" })).toBeVisible();
	rerender(switcher("month", change));
	rerender(
		<CalendarToolbar
			labels={{ ...viewLabels, views: { ...viewLabels.views, week: "Week" } }}
			level={2}
			title="December 2026"
			titleId="title"
			view="month"
			onMove={vi.fn()}
			onViewChange={change}
		/>,
	);
	await user.click(screen.getByRole("radio", { name: "Week" }));
	expect(change).toHaveBeenLastCalledWith("week");
});
