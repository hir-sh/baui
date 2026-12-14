import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Switch from "./Switch";

it("uses Space to toggle a named switch and its form value", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Settings">
			<Switch label="Alerts" name="alerts" />
		</form>,
	);
	const alerts = screen.getByRole("switch", { name: "Alerts" });
	expect(alerts).toHaveAttribute("type", "checkbox");
	await user.tab();
	expect(alerts).toHaveFocus();
	await user.keyboard(" ");
	expect(alerts).toBeChecked();
	expect(screen.getByRole("form")).toHaveFormValues({ alerts: true });
});
