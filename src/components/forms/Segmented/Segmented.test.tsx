import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Radio from "@/components/forms/Radio";

import Segmented from "./Segmented";

it("gives the segmented fieldset a name and one tab stop for its radios", async () => {
	const user = userEvent.setup();
	render(
		<>
			<Segmented aria-label="Graph" className="view">
				<Radio label="Line" name="style" value="line" defaultChecked />
				<Radio label="Bars" name="style" value="bars" />
			</Segmented>
			<button type="button">Apply</button>
		</>,
	);
	const group = screen.getByRole("group", { name: "Graph" });
	expect(group).toBeInstanceOf(HTMLFieldSetElement);
	expect(group).toHaveClass("baui-segmented", "view");
	const line = screen.getByRole("radio", { name: "Line" });
	await user.tab();
	expect(line).toHaveFocus();
	await user.tab();
	expect(screen.getByRole("button")).toHaveFocus();
	await user.tab({ shift: true });
	await user.keyboard("{ArrowRight}");
	expect(line).not.toBeChecked();
	expect(screen.getByRole("radio", { name: "Bars" })).toBeChecked();
	expect(group).toHaveFormValues({ style: "bars" });
});
