import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Checkbox from "./Checkbox";

it("submits independent checked values and skips disabled choices", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Report">
			<Checkbox label="Revenue" name="include" value="revenue" />
			<Checkbox label="Cost" name="include" value="cost" defaultChecked disabled />
			<Checkbox label="Tax" name="include" value="tax" defaultChecked />
		</form>,
	);
	await user.click(screen.getByText("Revenue"));
	expect(screen.getByRole("checkbox", { name: "Revenue" })).toBeChecked();
	await user.tab();
	expect(screen.getByRole("checkbox", { name: "Tax" })).toHaveFocus();
	const form = screen.getByRole<HTMLFormElement>("form");
	expect(form).toHaveFormValues({ include: ["revenue", "cost", "tax"] });
	expect(new FormData(form).getAll("include")).toEqual(["revenue", "tax"]);
});
