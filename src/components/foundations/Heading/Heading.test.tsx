import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Heading from "./Heading";

it("defaults to a level two section title", () => {
	render(<Heading className="topic">Orders</Heading>);
	expect(screen.getByRole("heading", { level: 2, name: "Orders" })).toHaveClass("baui-heading", "topic");
});

it.each([1, 2, 3, 4, 5, 6] as const)("renders a native heading at level %i", (level) => {
	render(<Heading level={level}>Overview</Heading>);
	expect(screen.getByRole("heading", { level })).toHaveTextContent("Overview");
});

it("keeps the outline level when a heading looks like another one", () => {
	render(
		<>
			<Heading level={1} size={3}>
				Settings
			</Heading>
			<Heading>Orders</Heading>
		</>,
	);
	expect(screen.getByRole("heading", { level: 1, name: "Settings" })).toHaveAttribute("data-size", "3");
	expect(screen.getByRole("heading", { level: 2, name: "Orders" })).not.toHaveAttribute("data-size");
});
