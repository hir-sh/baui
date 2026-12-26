import { render, screen, within } from "@testing-library/react";
import { expect, it } from "vitest";

import List from "./List";

it("names a section by its heading and keeps the footer outside the rows", () => {
	render(
		<List className="queue" footer={<button type="button">Show 4 more</button>} heading="Tomorrow" headingLevel={2}>
			<li>Morning post</li>
		</List>,
	);
	const rows = screen.getByRole("list", { name: "Tomorrow" });
	expect(rows).toHaveClass("baui-list", "queue");
	expect(rows).toHaveAttribute("data-variant", "cards");
	expect(screen.getByRole("heading", { level: 2, name: "Tomorrow" })).toBeVisible();
	expect(within(rows).queryByRole("button")).toBeNull();
	expect(rows.parentElement).toHaveClass("baui-list-group");
	expect(rows.nextElementSibling).toHaveClass("baui-list-footer");
});

it("renders the plain list alone when nothing surrounds it", () => {
	const { container, rerender } = render(
		<List variant="divided">
			<li>Notifications</li>
		</List>,
	);
	expect(container.firstElementChild).toBe(screen.getByRole("list"));
	expect(screen.getByRole("list")).toHaveAttribute("data-variant", "divided");
	expect(screen.getByRole("list")).not.toHaveAttribute("aria-labelledby");
	rerender(
		<List footer="All caught up">
			<li>Notifications</li>
		</List>,
	);
	expect(screen.queryByRole("heading")).toBeNull();
	expect(screen.getByText("All caught up")).toHaveClass("baui-list-footer");
	rerender(
		<List heading="Week">
			<li>Notifications</li>
		</List>,
	);
	expect(screen.getByRole("heading", { level: 3, name: "Week" })).toBeVisible();
	expect(container.querySelector(".baui-list-footer")).toBeNull();
});

it("puts a summary beside its heading, outside its name", () => {
	const { rerender } = render(<List heading="Today" summary="€84.20" />);
	expect(screen.getByRole("list", { name: "Today" })).toBeInTheDocument();
	expect(screen.getByRole("heading", { name: "Today" }).nextElementSibling).toHaveTextContent("€84.20");
	rerender(<List heading="Today" />);
	expect(screen.getByRole("heading", { name: "Today" }).nextElementSibling).toBeNull();
});
