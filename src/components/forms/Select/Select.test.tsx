import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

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
	// The default indicator is the shared chevron, drawn by the stylesheet like every other open and closed marker.
	expect(period.nextElementSibling).toHaveClass("baui-chevron");
	expect(period.nextElementSibling).toHaveAttribute("aria-hidden", "true");
	expect(period.parentElement?.querySelectorAll("svg")).toHaveLength(1);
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

it("hands every option's label to the sizer that keeps a compact trigger's width", () => {
	render(
		<Select
			aria-label="Status"
			icon={null}
			options={[
				{ label: "Paid", value: "paid" },
				{ label: "Open", options: [{ label: "Awaiting payment", value: "awaiting" }] },
			]}
			placeholder="Any status"
			variant="filter"
		>
			<>
				<option label="Sent back">Returned</option>
				<option label="">Refunded</option>
				<option>
					Last {30} <b>days</b>
				</option>
			</>
			{null}
		</Select>,
	);
	expect(screen.getByRole("combobox").parentElement).toHaveAttribute(
		"data-labels",
		["Any status", "Paid", "Awaiting payment", "Sent back", "Refunded", "Last 30 days"].join("\n"),
	);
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

it("shows a placeholder until a choice is made and restores it on reset", async () => {
	const user = userEvent.setup();
	render(
		<form>
			<Select aria-label="Warehouse" placeholder="Choose a warehouse" required>
				<option value="north">North</option>
				<option value="south">South</option>
			</Select>
			<button type="reset">Reset</button>
		</form>,
	);
	const warehouse = screen.getByRole("combobox", { name: "Warehouse" });
	expect(warehouse).toHaveValue("");
	expect(warehouse).toBeInvalid();
	const placeholder = screen.getByText("Choose a warehouse");
	expect(placeholder).toBeDisabled();
	expect(placeholder).toHaveAttribute("hidden");
	expect(placeholder).toHaveProperty("defaultSelected", true);
	await user.selectOptions(warehouse, "south");
	expect(warehouse).toHaveValue("south");
	expect(warehouse).toBeValid();
	await user.click(screen.getByRole("button", { name: "Reset" }));
	expect(warehouse).toHaveValue("");
});

it("builds options and groups from data before any children and keeps an app default", () => {
	render(
		<Select
			aria-label="Carrier"
			defaultValue="air"
			options={[
				{ value: "road", label: "Road" },
				{
					label: "Express",
					options: [
						{ value: "air", label: "Air" },
						{ value: "rail", label: "Rail", disabled: true },
					],
				},
				{ label: "Paused", disabled: true, options: [{ value: "sea", label: "Sea" }] },
			]}
			placeholder="Choose a carrier"
		>
			<option value="pickup">Pickup</option>
		</Select>,
	);
	const carrier = screen.getByRole("combobox", { name: "Carrier" });
	expect(carrier).toHaveValue("air");
	expect([...carrier.querySelectorAll("option")].map((item) => item.value)).toEqual([
		"",
		"road",
		"air",
		"rail",
		"sea",
		"pickup",
	]);
	expect(screen.getByRole("group", { name: "Express" })).toBeEnabled();
	expect(screen.getByRole("group", { name: "Paused" })).toBeDisabled();
	expect(screen.getByRole("option", { name: "Rail" })).toBeDisabled();
	expect(screen.getByRole("option", { name: "Road" })).toBeEnabled();
});

it("leaves a controlled value alone", () => {
	// React warns once when a select gets both value and defaultValue, so this first controlled render checks it.
	const warn = vi.spyOn(console, "error").mockImplementation(() => undefined);
	render(
		<Select
			aria-label="Size"
			options={[{ value: "s", label: "Small" }]}
			placeholder="Size"
			value="s"
			onChange={() => undefined}
		/>,
	);
	expect(screen.getByRole("combobox", { name: "Size" })).toHaveValue("s");
	render(<Select aria-label="Plain" options={[{ value: "a", label: "A" }]} />);
	const plain = screen.getByRole("combobox", { name: "Plain" });
	expect(plain).toHaveValue("a");
	expect(plain.querySelectorAll("option")).toHaveLength(1);
	expect(warn).not.toHaveBeenCalled();
	warn.mockRestore();
});

it("starts multiple selections and app values without the placeholder default", () => {
	// React warns when a multiple select gets a string default.
	const warn = vi.spyOn(console, "error").mockImplementation(() => undefined);
	render(
		<>
			<Select
				aria-label="Dock"
				defaultValue={undefined}
				options={[{ value: "east", label: "East" }]}
				placeholder="Choose a dock"
			/>
			<Select
				aria-label="Region"
				options={[
					{ value: "north", label: "North" },
					{ value: "", label: "Any region" },
				]}
			/>
			<Select aria-label="Regions" options={[{ value: "east", label: "East" }]} placeholder="Regions" multiple />
			<Select
				aria-label="Team"
				options={[{ value: "ops", label: "Ops" }]}
				placeholder="Choose a team"
				value={undefined}
			/>
			<Select
				aria-label="Owner"
				options={[{ value: "ana", label: "Ana" }]}
				placeholder="Choose"
				value=""
				onChange={() => undefined}
			/>
		</>,
	);
	expect(screen.getByRole("listbox", { name: "Regions" })).toHaveValue([]);
	expect(screen.getByRole("combobox", { name: "Team" })).toHaveValue("");
	expect(screen.getByRole("combobox", { name: "Owner" })).toHaveValue("");
	expect(screen.getByRole("combobox", { name: "Dock" })).toHaveValue("");
	expect(screen.getByRole("combobox", { name: "Region" })).toHaveValue("north");
	expect(warn).not.toHaveBeenCalled();
	warn.mockRestore();
});
