import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Select from "@/components/forms/Select";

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
