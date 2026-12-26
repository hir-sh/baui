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

test("a compact stepper keeps every name for screen readers", () => {
	const steps = (look: { compact?: boolean }) => (
		<Stepper aria-label="Checkout" {...look}>
			<Step>Address</Step>
			<Step active>Pay</Step>
		</Stepper>
	);
	const { rerender } = render(steps({}));
	const list = screen.getByRole("list", { name: "Checkout" });
	expect(list).not.toHaveAttribute("data-compact", "true");
	rerender(steps({ compact: true }));
	expect(list).toHaveAttribute("data-compact", "true");
	expect(list).toHaveTextContent("AddressPay");
});
