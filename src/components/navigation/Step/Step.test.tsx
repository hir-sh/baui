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
	expect(review).not.toHaveAttribute("data-status");
	const address = screen.getByRole("listitem", { current: false });
	expect(address.querySelector(".baui-step-mark")).toBeEmptyDOMElement();
	expect(address).toContainElement(screen.getByRole("link", { name: "Address" }));
});

test("finished and failed steps show a mark, read their status and can link back", () => {
	render(
		<ol>
			<Step description="Main St 4, Ulm" href="#address" status="complete" statusLabel="Completed">
				Address
			</Step>
			<Step status="error" statusLabel="Card declined" active>
				Payment
			</Step>
			<Step>Review</Step>
		</ol>,
	);
	const address = screen.getByText("Main St 4, Ulm").closest("li");
	const payment = screen.getByText("Payment").closest("li");
	const review = screen.getByText("Review").closest("li");
	// The status joins the link name, so a list of links still says which steps are done.
	expect(screen.getByRole("link", { name: "Address Completed" })).toHaveAttribute("href", "#address");
	expect(address).toHaveTextContent("Address CompletedMain St 4, Ulm");
	expect(address).not.toHaveAttribute("aria-current");
	expect(payment).toHaveAttribute("data-status", "error");
	expect(payment).toHaveAttribute("aria-current", "step");
	expect(payment).toHaveTextContent("Payment Card declined");
	expect(review).not.toHaveAttribute("aria-current");
	// A plain step is only its name: no link, hidden status or description.
	expect(review?.querySelector(".baui-step-text")?.innerHTML).toBe("<span>Review</span>");
	const marks = screen
		.getAllByRole("listitem")
		.map((step) => step.querySelector(".baui-step-mark svg path")?.getAttribute("d"));
	expect(marks).toEqual(["m5 12 5 5 9-10", "M12 5v8.5m0 5h.01", undefined]);
	expect(address?.querySelector(".baui-step-mark")).toHaveAttribute("aria-hidden", "true");
});
