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
