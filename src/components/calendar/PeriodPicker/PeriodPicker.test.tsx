import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps, SubmitEvent } from "react";
import { expect, it, vi } from "vitest";

import PeriodPicker from "./PeriodPicker";

const props = {
	labels: { name: "Period", start: "From", end: "To", apply: "Show" },
	lang: "en-GB",
	presets: [
		{ value: "last-7-days", label: "Last 7 days" },
		{ value: "month-to-date", label: "This month" },
	],
} satisfies ComponentProps<typeof PeriodPicker>;

// jsdom draws no popovers, so the closed panel counts as hidden.
const hidden = { hidden: true };
const trigger = () => document.querySelector("[popovertarget]");
const preset = (name: string) => screen.getByRole("button", { ...hidden, name });
const day = (name: string) => screen.getByLabelText<HTMLInputElement>(name);
const checks = (name: string) => preset(name).querySelectorAll("svg").length;
const fill = (name: string, value: string) => fireEvent.change(day(name), { target: { value } });

it("is a native form with a button for each preset, two date fields and the app's own fields", async () => {
	const submit = vi.fn((event: SubmitEvent) => {
		event.preventDefault();
	});
	const user = userEvent.setup();
	render(
		<PeriodPicker
			{...props}
			action="/reports"
			className="wide"
			data-testid="form"
			max="2026-12-14"
			min="2026-01-01"
			onSubmit={submit}
		>
			<input name="shop" type="hidden" value="harbour" />
		</PeriodPicker>,
	);
	const form = screen.getByTestId("form");
	expect(form).toHaveClass("baui-period", "wide");
	expect(form).toHaveAttribute("action", "/reports");
	expect(form).toHaveFormValues({ shop: "harbour", "period-start": "", "period-end": "" });
	expect(trigger()).toHaveTextContent(/^Period$/u);
	expect(preset("Last 7 days")).toHaveAttribute("name", "period");
	expect(preset("Last 7 days")).toHaveAttribute("value", "last-7-days");
	expect(preset("Last 7 days")).toHaveAttribute("formnovalidate");
	expect(day("From")).toBeRequired();
	expect(day("To")).toHaveAttribute("min", "2026-01-01");
	expect(day("To")).toHaveAttribute("max", "2026-12-14");
	fill("From", "2026-12-01");
	fill("To", "2026-12-10");
	await user.click(preset("Last 7 days"));
	await user.click(preset("Show"));
	expect(submit).toHaveBeenCalledTimes(2);
	expect(trigger()).toHaveTextContent(/^Period$/u);
});

it("names the chosen preset on the button and marks it in the list", () => {
	const { rerender } = render(<PeriodPicker {...props} name="time" value="month-to-date" />);
	expect(trigger()).toHaveTextContent(/^Period This month$/u);
	expect(preset("This month")).toHaveAttribute("aria-current", "true");
	expect(preset("This month")).toHaveAttribute("name", "time");
	expect(preset("Last 7 days")).not.toHaveAttribute("aria-current");
	expect(checks("This month")).toBe(1);
	expect(checks("Last 7 days")).toBe(0);
	expect(day("From")).toHaveAttribute("name", "time-start");
	expect(day("From")).toHaveValue("");
	rerender(<PeriodPicker {...props} value="since-the-move" />);
	expect(trigger()).toHaveTextContent(/^Period$/u);
});

it("shows days of one's own on the button and in the two fields", () => {
	const { rerender } = render(<PeriodPicker {...props} value={{ start: "2026-12-01", end: "2026-12-10" }} />);
	expect(trigger()).toHaveTextContent(/^Period 1\s?–\s?10 Dec 2026$/u);
	expect(day("From")).toHaveValue("2026-12-01");
	expect(day("To")).toHaveValue("2026-12-10");
	rerender(<PeriodPicker {...props} value={{ start: "2026-12-05", end: "2026-12-10" }} />);
	expect(day("From")).toHaveValue("2026-12-05");
	rerender(<PeriodPicker {...props} value={{ start: "2026-12-05", end: "2026-12-12" }} />);
	expect(day("To")).toHaveValue("2026-12-12");
	rerender(<PeriodPicker {...props} lang="ar-EG" value={{ start: "2026-12-09T09:30", end: "2026-12-10T09:30" }} />);
	expect(trigger()).toHaveTextContent("ديسمبر ٢٠٢٦");
	expect(day("From")).toHaveValue("2026-12-09");
});

it("tells the app the choice, keeps the page and closes", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const submit = vi.fn();
	render(<PeriodPicker {...props} defaultValue="last-7-days" noValidate onSubmit={submit} onValueChange={change} />);
	expect(trigger()).toHaveTextContent(/^Period Last 7 days$/u);
	const panel = screen.getByLabelText("Period");
	const close = vi.fn();
	Object.assign(panel, { hidePopover: close });
	await user.click(within(panel).getByRole("button", { ...hidden, name: "This month" }));
	expect(change).toHaveBeenLastCalledWith("month-to-date");
	expect(close).toHaveBeenCalledOnce();
	expect(submit, "A preset leaves the form alone").not.toHaveBeenCalled();
	expect(trigger()).toHaveTextContent(/^Period This month$/u);
	fill("From", "2026-12-10");
	fill("To", "2026-12-01");
	await user.click(preset("Show"));
	expect(change).toHaveBeenLastCalledWith({ start: "2026-12-01", end: "2026-12-10" });
	expect(close).toHaveBeenCalledTimes(2);
	expect(trigger()).toHaveTextContent(/^Period 1\s?–\s?10 Dec 2026$/u);
	expect(day("From")).toHaveValue("2026-12-01");
});

it("calls nothing for days that are not filled in, or when the app handles the form itself", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const { rerender } = render(<PeriodPicker {...props} data-testid="form" noValidate onValueChange={change} />);
	expect(fireEvent.submit(screen.getByTestId("form")), "The browser sends nothing").toBe(false);
	await user.click(preset("Show"));
	fill("From", "2026-12-01");
	fill("To", "2026-12-10");
	rerender(
		<PeriodPicker
			{...props}
			onSubmit={(event) => {
				event.preventDefault();
			}}
			onValueChange={change}
		/>,
	);
	await user.click(preset("Show"));
	expect(change).not.toHaveBeenCalled();
});

it("keeps the button that takes Enter in a date field out of the tab order and unnamed", () => {
	render(<PeriodPicker {...props} />);
	const first = document.querySelector('form [type="submit"]');
	expect(first).toHaveAttribute("tabindex", "-1");
	expect(first).toHaveAttribute("aria-hidden", "true");
	expect(first).not.toHaveAttribute("name");
});
