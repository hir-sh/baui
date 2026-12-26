import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import ActionBar from "./ActionBar";

it("holds the actions of a page in their order", () => {
	const ref = createRef<HTMLDivElement>();
	render(
		<ActionBar ref={ref} className="order" id="actions">
			<button type="button">More</button>
			<button type="button">Mark as packed</button>
		</ActionBar>,
	);
	expect(ref.current).toHaveClass("baui-action-bar", "order");
	expect(ref.current).toHaveAttribute("id", "actions");
	expect(ref.current).toContainElement(screen.getByRole("button", { name: "Mark as packed" }));
	expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["More", "Mark as packed"]);
});

it("stays in sight on large screens too when asked", () => {
	const { rerender } = render(<ActionBar>Save</ActionBar>);
	expect(screen.getByText("Save")).not.toHaveAttribute("data-sticky");
	rerender(<ActionBar sticky>Save</ActionBar>);
	expect(screen.getByText("Save")).toHaveAttribute("data-sticky", "true");
});
