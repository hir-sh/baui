import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import CalendarToolbar from "./CalendarToolbar";

it("moves back, to today and forward and keeps caller actions after the buttons", async () => {
	const user = userEvent.setup();
	const move = vi.fn();
	render(
		<CalendarToolbar
			labels={{ previous: "Previous month", next: "Next month", today: "Today" }}
			level={3}
			title="December 2026"
			titleId="title"
			onMove={move}
		>
			<a href="#all">All posts</a>
		</CalendarToolbar>,
	);
	expect(screen.getByRole("heading", { level: 3, name: "December 2026" })).toHaveAttribute("id", "title");
	await user.click(screen.getByRole("button", { name: "Previous month" }));
	await user.click(screen.getByRole("button", { name: "Today" }));
	await user.click(screen.getByRole("button", { name: "Next month" }));
	expect(move.mock.calls).toEqual([[-1], [0], [1]]);
	const controls = screen.getAllByRole("button").concat(screen.getByRole("link"));
	expect(controls.map((control) => control.textContent || control.getAttribute("aria-label"))).toEqual([
		"Today",
		"Previous month",
		"Next month",
		"All posts",
	]);
});
