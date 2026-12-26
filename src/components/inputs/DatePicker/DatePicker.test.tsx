import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import DatePicker from "./DatePicker";

const props = {
	"aria-label": "Delivery",
	labels: { open: "Open calendar", previous: "Previous month", next: "Next month" },
	lang: "en-GB",
} satisfies ComponentProps<typeof DatePicker>;

// jsdom draws no popovers, so the closed panel counts as hidden.
const hidden = { hidden: true };
const field = () => screen.getByLabelText<HTMLInputElement>("Delivery");
const opener = () => screen.getByRole("button", { name: "Open calendar" });
const panel = () => {
	const element = document.querySelector<HTMLElement>("[popover]");
	if (!element) {
		throw new Error("No panel");
	}
	return element;
};
const toggle = (newState: string) => {
	fireEvent(panel(), Object.assign(new Event("toggle"), { newState }));
};
const day = (name: RegExp) => screen.getByRole("button", { ...hidden, name });

beforeEach(() => {
	vi.useFakeTimers({ now: new Date("2026-12-14T12:00:00"), toFake: ["Date"] });
});
afterEach(() => {
	vi.useRealTimers();
});

it("is a native date input with a button for its month", () => {
	const ref = createRef<HTMLInputElement>();
	render(
		<form aria-label="Order">
			<DatePicker
				{...props}
				ref={ref}
				className="wide"
				defaultValue="2027-01-14"
				dir="rtl"
				max="2027-03-01"
				min="2027-01-05"
				name="day"
				style={{ margin: 0 }}
			/>
		</form>,
	);
	expect(field()).toBe(ref.current);
	expect(field()).toHaveAttribute("type", "date");
	expect(field()).toHaveAttribute("min", "2027-01-05");
	expect(field()).toHaveAttribute("max", "2027-03-01");
	expect(screen.getByRole("form")).toHaveFormValues({ day: "2027-01-14" });
	expect(field()).toHaveClass("baui-input", "wide");
	expect(field()).toHaveStyle({ margin: 0 });
	expect(document.querySelector(".baui-date-picker")).toHaveAttribute("dir", "rtl");
	expect(opener()).toBeEnabled();
	expect(opener()).toHaveAttribute("popovertarget", panel().id);
	expect(panel()).toHaveAttribute("aria-label", "Open calendar");
	expect(panel()).toBeEmptyDOMElement();
});

it("opens the month of its date and takes a pressed day like a typed one", async () => {
	const onChange = vi.fn();
	const onValueChange = vi.fn();
	render(
		<DatePicker
			{...props}
			defaultValue="2027-01-14"
			isDateDisabled={(date) => date === "2027-01-17"}
			onChange={onChange}
			onValueChange={onValueChange}
		/>,
	);
	toggle("open");
	expect(screen.getByRole("table", hidden)).toHaveAccessibleName("January 2027");
	expect(day(/14 January/u)).toHaveAttribute("aria-pressed", "true");
	expect(day(/17 January/u)).toBeDisabled();
	await userEvent.click(day(/20 January/u));
	expect(field()).toHaveValue("2027-01-20");
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2027-01-20");
	expect(onChange).toHaveBeenCalledOnce();
});

it("opens this month without a date, marks today and turns the pages", async () => {
	render(<DatePicker {...props} />);
	toggle("open");
	expect(day(/14 December 2026/u)).toHaveAttribute("aria-current", "date");
	expect(screen.queryAllByRole("button", { ...hidden, pressed: true })).toEqual([]);
	expect(screen.getAllByRole("columnheader", hidden)[0]).toHaveAccessibleName("Monday");
	await userEvent.click(day(/^Next month$/u));
	expect(day(/^Friday,? 1 January 2027$/u)).toBeInTheDocument();
	toggle("closed");
	toggle("open");
	expect(day(/14 December 2026/u)).toBeInTheDocument();
});

it.each([
	[{ min: "2027-02-10" }, "February 2027"],
	[{ max: "2026-10-31" }, "October 2026"],
])("opens the nearest month with days to pick for %o", (range, month) => {
	render(<DatePicker {...props} {...range} weekStartsOn={0} />);
	toggle("open");
	expect(screen.getByRole("table", hidden)).toHaveAccessibleName(month);
	expect(screen.getAllByRole("columnheader", hidden)[0]).toHaveAccessibleName("Sunday");
});

it.each(["0027-01-14", "0099-12-31", "20277-01-14"])("opens this month for %s, a year people mistype", (date) => {
	render(<DatePicker {...props} value={date} />);
	toggle("open");
	expect(screen.getByRole("table", hidden)).toHaveAccessibleName("December 2026");
});

it("opens the month of the first year with three digits", () => {
	render(<DatePicker {...props} defaultValue="0100-01-14" />);
	toggle("open");
	expect(screen.getByRole("table", hidden)).toHaveAccessibleName(/^January 100/u);
});

it("follows a controlled date and reports a typed one", () => {
	const onValueChange = vi.fn();
	const { rerender } = render(<DatePicker {...props} value="2027-01-14" onValueChange={onValueChange} />);
	fireEvent.change(field(), { target: { value: "2027-02-02" } });
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith("2027-02-02");
	expect(field()).toHaveValue("2027-01-14");
	rerender(<DatePicker {...props} value="" onValueChange={onValueChange} />);
	expect(field()).toHaveValue("");
});

it("returns to its first date with the form", async () => {
	render(
		<form aria-label="Order">
			<DatePicker {...props} defaultValue="2027-01-14" />
		</form>,
	);
	fireEvent.change(field(), { target: { value: "2027-02-02" } });
	expect(field()).toHaveValue("2027-02-02");
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(field()).toHaveValue("2027-01-14");
	});
	toggle("open");
	expect(day(/14 January/u)).toHaveAttribute("aria-pressed", "true");
});

it.each([{ disabled: true }, { readOnly: true }])("keeps the month closed with %o", (state) => {
	render(<DatePicker {...props} {...state} />);
	expect(opener()).toBeDisabled();
});

it("starts closed, keeps the month open while people turn pages and closes it after a day", async () => {
	const togglePopover = vi.fn();
	Object.defineProperty(HTMLElement.prototype, "togglePopover", { configurable: true, value: togglePopover });
	render(<DatePicker {...props} defaultValue="2027-01-14" />);
	expect(togglePopover).toHaveBeenLastCalledWith(false);
	toggle("open");
	expect(togglePopover).toHaveBeenLastCalledWith(expect.objectContaining({ force: true }));
	await userEvent.click(day(/^Next month$/u));
	expect(togglePopover).toHaveBeenCalledTimes(2);
	await userEvent.click(day(/20 February/u));
	expect(togglePopover).toHaveBeenLastCalledWith(false);
	Reflect.deleteProperty(HTMLElement.prototype, "togglePopover");
});

it("opens the current month for a year with a digit too many", () => {
	render(<DatePicker {...props} value="20277-01-14" />);
	toggle("open");
	expect(day(/14 December 2026/u)).toBeInTheDocument();
});

it("stays on the month people went to while it closes", async () => {
	render(<DatePicker {...props} />);
	toggle("open");
	await userEvent.click(day(/^Next month$/u));
	toggle("closed");
	expect(day(/14 January 2027/u)).toBeInTheDocument();
});
