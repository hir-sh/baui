import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import DayEvents from "./DayEvents";

it("names the day list by its heading and explains an empty day", () => {
	render(
		<DayEvents empty="Nothing planned" id="day" title="Friday, December 25">
			{[]}
		</DayEvents>,
	);
	const list = document.getElementById("day");
	expect(list).toHaveAttribute("aria-labelledby", "day-title");
	expect(list?.tagName).toBe("SECTION");
	expect(list).toHaveAttribute("popover", "auto");
	expect(list).toHaveClass("baui-popover", "baui-day-events");
	expect(screen.getByRole("heading", { hidden: true, level: 3 })).toHaveAttribute("id", "day-title");
	expect(screen.getByRole("heading", { hidden: true, level: 3 })).toHaveTextContent("Friday, December 25");
	expect(screen.getByText("Nothing planned")).toBeInTheDocument();
	expect(screen.queryByRole("list", { hidden: true })).not.toBeInTheDocument();
	expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
});

it("lists events and offers a closing create button only with its label and handler", async () => {
	const user = userEvent.setup();
	const create = vi.fn();
	const { rerender } = render(
		<DayEvents createLabel="Plan a post" empty="Nothing" id="day" title="Today" onCreate={create}>
			{[<li key="a">Launch</li>]}
		</DayEvents>,
	);
	expect(screen.getByRole("listitem", { hidden: true })).toHaveTextContent("Launch");
	expect(screen.queryByText("Nothing")).not.toBeInTheDocument();
	const button = screen.getByRole("button", { hidden: true, name: "Plan a post" });
	expect(button).toHaveAttribute("popovertarget", "day");
	await user.click(button);
	expect(create).toHaveBeenCalledOnce();
	rerender(
		<DayEvents createLabel="Plan a post" empty="Nothing" id="day" title="Today">
			{[]}
		</DayEvents>,
	);
	expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
	rerender(
		<DayEvents createLabel={undefined} empty="Nothing" id="day" title="Today" onCreate={create}>
			{[]}
		</DayEvents>,
	);
	expect(screen.queryByRole("button", { hidden: true })).not.toBeInTheDocument();
});
