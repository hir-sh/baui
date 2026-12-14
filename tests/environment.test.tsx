import { getByRole } from "@testing-library/dom";
import { render } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

it("supports native keyboard interaction and form data in React tests", async () => {
	const user = userEvent.setup();
	const { container } = render(
		<form aria-label="Preferences">
			<label>
				<input name="updates" type="checkbox" />
				Updates
			</label>
		</form>,
	);
	const checkbox = getByRole(container, "checkbox", { name: "Updates" });
	await user.tab();
	expect(checkbox).toHaveFocus();
	await user.keyboard(" ");
	expect(checkbox).toBeChecked();
	const form = getByRole<HTMLFormElement>(container, "form", { name: "Preferences" });
	expect(new FormData(form).get("updates")).toBe("on");
});
