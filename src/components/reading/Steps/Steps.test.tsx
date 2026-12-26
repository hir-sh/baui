import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Steps from "./Steps";

const steps = [{ title: "Open your order", content: "It is in the email." }, { title: "Print the label" }];

it("is a list in order with a heading for every step", () => {
	const { rerender } = render(<Steps aria-label="Send it back" className="help" steps={steps} />);
	const list = screen.getByRole("list", { name: "Send it back" });
	expect(list.tagName).toBe("OL");
	expect(list).toHaveClass("baui-steps", "help");
	const [first, second] = screen.getAllByRole("listitem");
	expect(first).toHaveTextContent("Open your orderIt is in the email.");
	expect(second?.children).toHaveLength(1);
	expect(screen.getByRole("heading", { level: 3, name: "Open your order" })).toBeInTheDocument();
	for (const level of [2, 4] as const) {
		rerender(<Steps headingLevel={level} steps={steps} />);
		expect(screen.getAllByRole("heading", { level })).toHaveLength(2);
	}
});
