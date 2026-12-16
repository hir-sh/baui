import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { expect, it } from "vitest";

import Input from "@/components/forms/Input";
import Textarea from "@/components/forms/Textarea";

import Field from "./Field";

it("links help and errors without losing edits when validation changes", async () => {
	const user = userEvent.setup();
	const field = (error?: string) => (
		<Field className="contact" controlId="address" error={error} help="Work address" label="Email">
			{(control) => <Input {...control} type="email" required />}
		</Field>
	);
	const { rerender } = render(field());
	const email = screen.getByRole("textbox", { name: "Email" });
	expect(email.parentElement).toHaveClass("baui-field", "contact");
	expect(email).toHaveAttribute("id", "address");
	expect(email).toHaveAccessibleDescription("Work address");
	await user.click(screen.getByText("Email"));
	expect(email).toHaveFocus();
	await user.keyboard("team@example.org");
	rerender(field("Use the store domain"));
	expect(email).toHaveValue("team@example.org");
	expect(email).toHaveAttribute("aria-invalid", "true");
	expect(email).toHaveAttribute("aria-describedby", "address-help address-error");
	expect(email).toHaveAccessibleDescription("Work address Use the store domain");
	expect(screen.getByRole("alert")).toHaveTextContent("Use the store domain");
	rerender(field());
	expect(email).not.toHaveAttribute("aria-invalid");
	expect(email).toHaveAttribute("aria-describedby", "address-help");
	expect(screen.queryByRole("alert")).toBeNull();
	expect(email).toBeValid();
});

it("gives repeated fields separate labels and only references rendered descriptions", () => {
	render(
		<>
			<Field label="Notes">{(control) => <Textarea {...control} />}</Field>
			<Field error="Use fewer words" label="Summary">
				{(control) => <Textarea {...control} />}
			</Field>
		</>,
	);
	const notes = screen.getByRole("textbox", { name: "Notes" });
	const summary = screen.getByRole("textbox", { name: "Summary" });
	expect(notes.id).not.toBe(summary.id);
	expect(notes).not.toHaveAttribute("aria-describedby");
	expect(summary).toHaveAccessibleDescription("Use fewer words");
	expect(summary).toBeInvalid();
});

it("marks a required field without changing its name", () => {
	render(
		<>
			<Field label="Email" required>
				{(control) => <Input {...control} type="email" />}
			</Field>
			<Field label="Company" required={false}>
				{(control) => <Input {...control} />}
			</Field>
		</>,
	);
	const email = screen.getByRole("textbox", { name: "Email" });
	expect(email).toBeRequired();
	expect(screen.getByText("*")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("*")).toHaveClass("baui-field-required");
	expect(screen.getByText("*").parentElement).toHaveAttribute("for", email.id);
	const company = screen.getByRole("textbox", { name: "Company" });
	expect(company).not.toBeRequired();
	expect(screen.getAllByText("*")).toHaveLength(1);
});
