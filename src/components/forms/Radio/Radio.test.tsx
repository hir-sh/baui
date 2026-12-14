import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Radio from "./Radio";

it("changes only the selected value in the matching radio group", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Export">
			<Radio label="Weekly" name="period" value="week" defaultChecked />
			<Radio label="Monthly" name="period" value="month" />
			<Radio label="CSV" name="format" value="csv" defaultChecked />
		</form>,
	);
	await user.click(screen.getByText("Monthly"));
	expect(screen.getByRole("radio", { name: "Weekly" })).not.toBeChecked();
	expect(screen.getByRole("form")).toHaveFormValues({ period: "month", format: "csv" });
});
