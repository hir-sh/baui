import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import Radio from "@/components/forms/Radio";

import Segmented from "./Segmented";

it("gives the segmented fieldset a name and one tab stop for its radios", async () => {
	const user = userEvent.setup();
	render(
		<>
			<Segmented aria-label="Graph" className="view">
				<Radio label="Line" name="style" value="line" defaultChecked />
				<Radio label="Bars" name="style" value="bars" />
			</Segmented>
			<button type="button">Apply</button>
		</>,
	);
	const group = screen.getByRole("group", { name: "Graph" });
	expect(group).toBeInstanceOf(HTMLFieldSetElement);
	expect(group).toHaveClass("baui-segmented", "view");
	const line = screen.getByRole("radio", { name: "Line" });
	await user.tab();
	expect(line).toHaveFocus();
	await user.tab();
	expect(screen.getByRole("button")).toHaveFocus();
	await user.tab({ shift: true });
	await user.keyboard("{ArrowRight}");
	expect(line).not.toBeChecked();
	expect(screen.getByRole("radio", { name: "Bars" })).toBeChecked();
	expect(group).toHaveFormValues({ style: "bars" });
});

it("builds radios from data and reports each choice", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const views = [
		{ value: "list", label: "List" },
		{ value: "grid", label: "Grid" },
		{ value: "map", label: <svg />, "aria-label": "Map", disabled: true },
	];
	const { unmount } = render(
		<form aria-label="Orders">
			<Segmented aria-label="View" defaultValue="grid" name="view" options={views} onValueChange={change} />
		</form>,
	);
	const form = screen.getByRole("form", { name: "Orders" });
	expect(form).toHaveFormValues({ view: "grid" });
	expect(screen.getByRole("radio", { name: "Map" })).toBeDisabled();
	await user.click(screen.getByRole("radio", { name: "List" }));
	expect(change).toHaveBeenCalledExactlyOnceWith("list");
	expect(form).toHaveFormValues({ view: "list" });
	unmount();
	render(<Segmented aria-label="View" name="view" options={views} value="grid" />);
	await user.click(screen.getByRole("radio", { name: "List" }));
	expect(screen.getByRole("radio", { name: "Grid" })).toBeChecked();
});

it("matches a numeric default as text and names the fieldset only for Radio children", () => {
	render(
		<>
			<Segmented
				aria-label="Days"
				defaultValue={7}
				name="days"
				options={[
					{ value: "1", label: "1 day" },
					{ value: "7", label: "7 days" },
				]}
			/>
			<Segmented aria-label="Units" name="units">
				<Radio label="Metric" name="unit" value="metric" />
			</Segmented>
		</>,
	);
	expect(screen.getByRole("radio", { name: "7 days" })).toBeChecked();
	expect(screen.getByRole("radio", { name: "1 day" })).not.toBeChecked();
	expect(screen.getByRole("group", { name: "Days" })).not.toHaveAttribute("name");
	expect(screen.getByRole("group", { name: "Units" })).toHaveAttribute("name", "units");
});

it("keeps unnamed segments in one group", async () => {
	const user = userEvent.setup();
	const days = [
		{ value: "day", label: "Day" },
		{ value: "week", label: "Week" },
	];
	render(
		<>
			<Segmented aria-label="Range" defaultValue="day" name="" options={days} />
			<Segmented
				aria-label="Compare"
				options={[
					{ value: "month", label: "Month" },
					{ value: "year", label: "Year" },
				]}
			/>
		</>,
	);
	const day = screen.getByRole("radio", { name: "Day" });
	const week = screen.getByRole("radio", { name: "Week" });
	const month = screen.getByRole("radio", { name: "Month" });
	expect(day).toHaveAttribute("name", week.getAttribute("name"));
	expect(day.getAttribute("name")).not.toBe("");
	expect(month).toHaveAttribute("name", screen.getByRole("radio", { name: "Year" }).getAttribute("name"));
	expect(month.getAttribute("name")).not.toBeNull();
	expect(month.getAttribute("name")).not.toBe(day.getAttribute("name"));
	await user.click(week);
	expect(day).not.toBeChecked();
	expect(week).toBeChecked();
});

it("takes its name from a heading and marks an error on every segment, or on itself around radios", () => {
	const { rerender } = render(
		<>
			<h2 id="size">Size</h2>
			<Segmented aria-labelledby="size" options={[{ value: "s", label: "Small" }]} aria-invalid />
		</>,
	);
	expect(screen.getByRole("group", { name: "Size" })).toContainElement(screen.getByRole("radio", { name: "Small" }));
	expect(screen.getByRole("radio", { name: "Small" })).toBeInvalid();
	rerender(
		<Segmented aria-label="Size" aria-invalid>
			<Radio label="Large" name="size" value="l" />
		</Segmented>,
	);
	expect(screen.getByRole("group", { name: "Size" })).toHaveAttribute("data-invalid", "true");
	rerender(<Segmented aria-label="Size" options={[{ value: "s", label: "Small" }]} />);
	expect(screen.getByRole("group", { name: "Size" })).not.toHaveAttribute("data-invalid");
});
