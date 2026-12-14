import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Select from "./Select";

it("keeps the icon decorative and forwards the ref and form attributes to the native trigger", () => {
	const ref = createRef<HTMLSelectElement>();
	render(
		<form aria-label="Filters">
			<Select
				ref={ref}
				aria-label="Period"
				className="period"
				dir="rtl"
				icon={<svg />}
				name="range"
				variant="period"
			>
				<option value="week">Week</option>
			</Select>
		</form>,
	);
	const period = screen.getByRole("combobox", { name: "Period" });
	expect(ref.current).toBe(period);
	expect(period).toHaveClass("baui-select", "period");
	expect(period.parentElement).toHaveAttribute("data-variant", "period");
	expect(period.parentElement).toHaveAttribute("dir", "rtl");
	expect(period.previousElementSibling).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByRole("form")).toHaveFormValues({ range: "week" });
});

it("uses the supplied filter indicator in place of the default chevron", () => {
	render(
		<Select aria-label="Filter" icon={null} indicator={<svg aria-hidden="true" id="chevron" />} variant="filter">
			<option>All</option>
		</Select>,
	);
	const filter = screen.getByRole("combobox");
	expect(filter.className).toBe("baui-select");
	expect(filter.nextElementSibling).toHaveAttribute("id", "chevron");
	expect(filter.parentElement?.querySelectorAll("svg")).toHaveLength(1);
});

it("submits multiple selections and restores the initial choice on reset", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Export">
			<Select aria-label="Stores" className="stores" defaultValue={["A"]} name="store" multiple>
				<optgroup label="East">
					<option>A</option>
					<option>B</option>
				</optgroup>
			</Select>
			<button type="reset">Reset</button>
		</form>,
	);
	const stores = screen.getByRole("listbox", { name: "Stores" });
	expect(stores.closest(".baui-picker")).toBeNull();
	expect(stores).toHaveClass("baui-select", "stores");
	await user.selectOptions(stores, "B");
	const form = screen.getByRole<HTMLFormElement>("form");
	expect(new FormData(form).getAll("store")).toEqual(["A", "B"]);
	await user.click(screen.getByRole("button"));
	expect(stores).toHaveValue(["A"]);
});
