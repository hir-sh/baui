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
	expect(process).toContainElement(screen.getByRole("listitem"));
});
