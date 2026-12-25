import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Chip from "@/components/forms/Chip";

import ChipGroup from "./ChipGroup";

it("names the group with its legend and disables every chip", () => {
	render(
		<ChipGroup className="reasons" legend="Why cancel? Optional" disabled>
			<Chip name="reason" type="radio" value="price">
				Price too high
			</Chip>
		</ChipGroup>,
	);
	const group = screen.getByRole("group", { name: "Why cancel? Optional" });
	expect(group).toBeInstanceOf(HTMLFieldSetElement);
	expect(group).toHaveClass("baui-chips", "reasons");
	expect(group.firstElementChild?.localName).toBe("legend");
	expect(screen.getByRole("radio", { name: "Price too high" })).toBeDisabled();
});

it("leaves the legend out when the group is named another way", () => {
	render(
		<>
			<h2 id="status">Status</h2>
			<ChipGroup aria-label="Show">
				<Chip value="waiting">Waiting</Chip>
			</ChipGroup>
			<ChipGroup aria-labelledby="status">
				<Chip value="open">Open</Chip>
			</ChipGroup>
		</>,
	);
	for (const name of ["Show", "Status"]) {
		expect(screen.getByRole("group", { name }).querySelector("legend")).toBeNull();
	}
});
