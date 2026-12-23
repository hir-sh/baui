import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Calendar from "./Calendar";

it("places every date of a leap February under localized Monday-first headers", () => {
	const ref = createRef<HTMLTableElement>();
	render(<Calendar ref={ref} className="schedule" lang="de-DE" month="2024-02" />);
	const table = screen.getByRole("table", { name: "Februar 2024" });
	expect(table).toBe(ref.current);
	expect(table).toHaveClass("baui-calendar", "schedule");
	expect(table).toHaveAttribute("lang", "de-DE");
	const headers = screen.getAllByRole("columnheader");
	expect(headers).toHaveLength(7);
	expect(headers[0]).toHaveAccessibleName("Montag");
	expect(headers[0]).toHaveTextContent("Mo");
	expect(headers[6]).toHaveAccessibleName("Sonntag");
	expect(headers[3]).toHaveAttribute("scope", "col");
	const cells = screen.getAllByRole("cell");
	expect(cells).toHaveLength(35);
	expect(cells[2]).toBeEmptyDOMElement();
	expect(cells[3]).toHaveTextContent(/^1$/u);
	expect(cells[31]).toHaveTextContent("29");
	expect(cells[32]).toBeEmptyDOMElement();
	expect(screen.getAllByRole("time")).toHaveLength(29);
	expect(screen.getByText("29")).toHaveAttribute("datetime", "2024-02-29");
});

it("keeps French abbreviations available and shortens long Arabic words without losing the names", () => {
	const { unmount } = render(<Calendar lang="fr-FR" month="2026-12" />);
	expect(screen.getByRole("columnheader", { name: "lundi" })).toHaveTextContent("lun.");
	unmount();
	render(<Calendar dir="rtl" lang="ar-EG" month="2026-12" />);
	expect(screen.getByRole("columnheader", { name: "الاثنين" })).toHaveTextContent(/^ن$/u);
});

it("allows date links and a caption override in a six-week Sunday-first layout", () => {
	render(
		<Calendar
			caption="Appointments"
			lang="en-US"
			month="2026-08"
			renderDay={({ date, day, label }) => (
				<a aria-label={label} href={`/day/${date}`}>
					{day}
				</a>
			)}
			weekStartsOn={0}
		/>,
	);
	expect(screen.getByRole("table")).toHaveAccessibleName("Appointments");
	expect(screen.getAllByRole("columnheader")[0]).toHaveAccessibleName("Sunday");
	expect(screen.getAllByRole("row")).toHaveLength(7);
	expect(screen.getAllByRole("cell")[6]).toHaveTextContent(/^1$/u);
	expect(screen.getAllByRole("link")).toHaveLength(31);
	expect(screen.getByRole("link", { name: "Monday, August 31, 2026" })).toHaveAttribute("href", "/day/2026-08-31");
});

it("keeps native form behavior and honors Gregorian dates for other locale calendars", async () => {
	render(
		<form aria-label="Book">
			<Calendar
				lang="en-US-u-ca-islamic"
				month="2026-02"
				renderDay={({ date, day, label }) => (
					<button aria-label={label} disabled={day === "1"} type="button" value={date}>
						{day}
					</button>
				)}
				weekStartsOn={6}
			/>
		</form>,
	);
	expect(screen.getByRole("table")).toHaveAccessibleName("February 2026");
	expect(screen.getAllByRole("cell")[1]).toHaveTextContent(/^1$/u);
	expect(screen.getAllByRole("button")).toHaveLength(28);
	await userEvent.tab();
	const second = screen.getByRole("button", { name: "Monday, February 2, 2026" });
	expect(second).toHaveFocus();
	expect(second).toHaveAttribute("value", "2026-02-02");
});

it("omits padding weeks when the month fills four rows exactly", () => {
	render(<Calendar lang="en" month="2021-02" />);
	expect(screen.getByText("February 2021").tagName).toBe("CAPTION");
	expect(screen.getAllByRole("cell")).toHaveLength(28);
	expect(screen.getAllByRole("row")).toHaveLength(5);
});

it.each(["2025-14", "2025-1", "2025-03-10"])("rejects invalid month %s", (month) => {
	expect(() => renderToStaticMarkup(<Calendar lang="en" month={month} />)).toThrow(
		"Calendar requires a valid YYYY-MM month",
	);
});

const pick = (props: Partial<ComponentProps<typeof Calendar>>) => (
	<Calendar lang="en-US" month="2026-12" onSelectDate={vi.fn()} {...props} />
);
const day = (name: string) => screen.getByRole("button", { name: new RegExp(`December ${name}, 2026`, "u") });

it("offers enabled days as buttons between min and max and calls back with a new range", async () => {
	const onSelectDate = vi.fn();
	const open = { isDateDisabled: (date: string) => date === "2026-12-24", max: "2026-12-28", min: "2026-12-03" };
	render(pick({ ...open, onSelectDate, today: "2026-12-15" }));
	expect(screen.getAllByRole("button")).toHaveLength(31);
	expect(day("2")).toBeDisabled();
	expect(day("3")).toBeEnabled();
	expect(day("24")).toBeDisabled();
	expect(day("28")).toBeEnabled();
	expect(day("29")).toBeDisabled();
	expect(day("15")).toHaveAttribute("aria-current", "date");
	expect(day("16")).not.toHaveAttribute("aria-current");
	expect(day("15")).toHaveAttribute("aria-pressed", "false");
	await userEvent.click(day("2"));
	expect(onSelectDate).not.toHaveBeenCalled();
	await userEvent.click(day("4"));
	expect(onSelectDate).toHaveBeenCalledExactlyOnceWith("2026-12-04", { start: "2026-12-04" });
});

it("marks the picked date and completes, reverses and restarts ranges", async () => {
	const onSelectDate = vi.fn();
	const { rerender } = render(pick({ onSelectDate, selected: "2026-12-09" }));
	expect(day("9")).toHaveAttribute("aria-pressed", "true");
	expect(day("9").closest("td")).toHaveAttribute("data-range", "only");
	expect(day("10")).toHaveAttribute("aria-pressed", "false");
	await userEvent.click(day("12"));
	expect(onSelectDate).toHaveBeenLastCalledWith("2026-12-12", { start: "2026-12-12" });
	rerender(pick({ onSelectDate, selected: { start: "2026-12-10" } }));
	expect(day("10").closest("td")).toHaveAttribute("data-range", "only");
	await userEvent.click(day("20"));
	expect(onSelectDate).toHaveBeenLastCalledWith("2026-12-20", { start: "2026-12-10", end: "2026-12-20" });
	await userEvent.click(day("5"));
	expect(onSelectDate).toHaveBeenLastCalledWith("2026-12-05", { start: "2026-12-05", end: "2026-12-10" });
	rerender(pick({ onSelectDate, selected: { start: "2026-12-10", end: "2026-12-14" } }));
	expect(day("9").closest("td")).not.toHaveAttribute("data-range");
	expect(day("10").closest("td")).toHaveAttribute("data-range", "start");
	expect(day("12").closest("td")).toHaveAttribute("data-range", "inside");
	expect(day("14").closest("td")).toHaveAttribute("data-range", "end");
	expect(day("15").closest("td")).not.toHaveAttribute("data-range");
	expect(screen.getAllByRole("button", { pressed: true })).toHaveLength(5);
	await userEvent.click(day("16"));
	expect(onSelectDate).toHaveBeenLastCalledWith("2026-12-16", { start: "2026-12-16" });
	rerender(pick({ onSelectDate, selected: { start: "2026-12-10", end: "2026-12-10" } }));
	expect(day("10").closest("td")).toHaveAttribute("data-range", "only");
	rerender(pick({ onSelectDate, selected: { start: "2026-12-14", end: "2026-12-10" } }));
	expect(day("10").closest("td")).toHaveAttribute("data-range", "start");
	expect(day("14").closest("td")).toHaveAttribute("data-range", "end");
});

it("passes each day's state to custom days and marks today on plain dates", () => {
	const renderDay = vi.fn(({ day: number }: { day: string }) => <span>{number}</span>);
	const isDateDisabled = (date: string) => date.endsWith("-02");
	const { rerender } = render(pick({ isDateDisabled, renderDay, selected: "2026-12-01", today: "2026-12-03" }));
	expect(renderDay).toHaveBeenCalledWith({
		date: "2026-12-01",
		day: "1",
		disabled: false,
		label: "Tuesday, December 1, 2026",
		selected: true,
		today: false,
	});
	expect(renderDay).toHaveBeenCalledWith(
		expect.objectContaining({ date: "2026-12-02", disabled: true, selected: false }),
	);
	expect(renderDay).toHaveBeenCalledWith(expect.objectContaining({ date: "2026-12-03", today: true }));
	rerender(<Calendar lang="en-US" month="2026-12" today="2026-12-03" />);
	expect(screen.getByText("3")).toHaveAttribute("aria-current", "date");
	expect(screen.getByText("4")).not.toHaveAttribute("aria-current");
	expect(screen.queryByRole("button")).not.toBeInTheDocument();
});

const steps = { nextLabel: "Next month", previousLabel: "Previous month" };
const stops = () => screen.getAllByRole("button").filter((button) => button.tabIndex === 0);
const limits = { max: "2027-02-10", min: "2026-12-03" };
const closed = ["2026-12-17", "2026-12-19", "2027-01-09"];
const isDateDisabled = (date: string) => closed.includes(date) || new Date(date).getUTCDay() === 0;
const Live = () => {
	const [month, setMonth] = useState("2026-12");
	return pick({ ...limits, isDateDisabled, month, onMonthChange: setMonth, selected: "2026-12-10" });
};

it.each([
	["{ArrowDown}{ArrowLeft}", "Wednesday, December 23, 2026"],
	["{ArrowRight}{ArrowRight}{ArrowRight}", "Monday, December 14, 2026"],
	["{ArrowUp}{ArrowUp}", "Thursday, December 3, 2026"],
	["{Home}{Home}", "Monday, December 7, 2026"],
	["{End}", "Saturday, December 12, 2026"],
	["{ArrowRight}{ArrowDown}{End}", "Friday, December 18, 2026"],
	["{PageDown}", "Monday, January 11, 2027"],
	["{PageUp}", "Thursday, December 3, 2026"],
	["{Shift>}{PageDown}{/Shift}", "Wednesday, February 10, 2027"],
	["{Control>}{ArrowRight}{/Control}a", "Thursday, December 10, 2026"],
])("%s moves from the picked day to the nearest open one", async (keys, name) => {
	render(<Live />);
	await userEvent.tab();
	await userEvent.keyboard(keys);
	expect(stops()).toEqual([document.activeElement]);
	expect(document.activeElement).toHaveAccessibleName(name);
});

it("puts its tab stop on the picked day, today or the first open day, and keeps focus in a new month", async () => {
	const early = { min: "2026-12-04", today: "2026-12-15" };
	const { rerender } = render(pick({ ...early, selected: "2026-12-02" }));
	expect(stops()).toEqual([day("15")]);
	rerender(pick({ ...early, selected: { start: "2026-11-28", end: "2026-12-08" } }));
	expect(stops()).toEqual([day("8")]);
	await userEvent.click(day("20"));
	expect(stops()).toEqual([day("20")]);
	await userEvent.keyboard("{PageDown}{ArrowDown}{ArrowRight}");
	expect(day("31")).toHaveFocus();
	rerender(pick({ month: "2027-01" }));
	expect(stops()).toEqual([document.activeElement]);
	rerender(pick({ max: "2026-12-31", month: "2027-02" }));
	rerender(pick({ month: "2027-03" }));
	expect(document.body).toHaveFocus();
});

it("asks for another month only when a key leaves this one, and gets focus there unless it moved on", async () => {
	const onMonthChange = vi.fn();
	const { rerender } = render(pick({ onMonthChange, selected: "2026-12-30" }));
	await userEvent.tab();
	await userEvent.keyboard("{ArrowRight}");
	expect(fireEvent.keyDown(day("31"), { key: "ArrowRight" })).toBe(false);
	expect(onMonthChange).toHaveBeenCalledExactlyOnceWith("2027-01");
	expect(day("31")).toHaveFocus();
	await userEvent.tab();
	rerender(pick({ month: "2027-01", onMonthChange }));
	expect(document.body).toHaveFocus();
});

it("steps between months up to min and max, and only the title names the table", async () => {
	const onMonthChange = vi.fn();
	const props = { ...steps, max: "2027-01-31", min: "2026-12-03", onMonthChange };
	const { rerender } = render(pick(props));
	const button = (name: string) => screen.getByRole("button", { name });
	expect(screen.getByRole("table")).toHaveAttribute("aria-labelledby", screen.getByText("December 2026").id);
	await userEvent.click(button("Previous month"));
	await userEvent.click(button("Next month"));
	expect(onMonthChange).toHaveBeenCalledExactlyOnceWith("2027-01");
	rerender(pick({ ...props, "aria-label": "Deliveries", month: "2027-01" }));
	expect(screen.getByRole("table")).toHaveAccessibleName("Deliveries");
	expect(button("Next month")).toHaveAttribute("aria-disabled", "true");
	await userEvent.click(button("Previous month"));
	expect(onMonthChange).toHaveBeenLastCalledWith("2026-12");
	rerender(pick({ ...props, nextLabel: undefined }));
	expect(screen.queryByRole("button", { name: "Previous month" })).not.toBeInTheDocument();
});
