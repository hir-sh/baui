import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Step from "./Step";

test("only the active step is current and other steps can be links", () => {
	render(
		<ol>
			<Step>
				<a href="#address">Address</a>
			</Step>
			<Step value={3} active>
				Review
			</Step>
		</ol>,
	);
	const review = screen.getByRole("listitem", { current: "step" });
	expect(review).toHaveTextContent("Review");
	expect(review).toHaveAttribute("value", "3");
	const address = screen.getByRole("listitem", { current: false });
	expect(address).not.toHaveAttribute("aria-current");
	expect(address).toContainElement(screen.getByRole("link", { name: "Address" }));
});
