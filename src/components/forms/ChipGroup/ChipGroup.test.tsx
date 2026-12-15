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
		<ChipGroup aria-label="Show">
			<Chip value="waiting">Waiting</Chip>
		</ChipGroup>,
	);
	expect(screen.getByRole("group", { name: "Show" }).querySelector("legend")).toBeNull();
});
