import { render, screen } from "@testing-library/react";
import { expect, test } from "vitest";

import Step from "@/components/navigation/Step";

import Stepper from "./Stepper";

test("the workflow continues an ordered list from a previous page", () => {
	render(
		<Stepper aria-label="Checkout" className="process" start={3}>
			<Step>Pay</Step>
		</Stepper>,
	);
	const process = screen.getByRole("list", { name: "Checkout" });
	expect(process).toHaveClass("baui-stepper", "process");
	expect(process).toHaveProperty("start", 3);
	expect(process).toHaveAttribute("data-orientation", "horizontal");
	expect(process).toContainElement(screen.getByRole("listitem"));
});

test("steps can run down a column", () => {
	render(
		<Stepper aria-label="Setup" orientation="vertical">
			<Step>Connect</Step>
		</Stepper>,
	);
	expect(screen.getByRole("list", { name: "Setup" })).toHaveAttribute("data-orientation", "vertical");
});
