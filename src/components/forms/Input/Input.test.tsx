import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Input from "./Input";

it("exposes native email validation and the edited value through the input ref", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	render(<Input ref={ref} aria-label="Email" className="recipient" type="email" required />);
	const email = screen.getByRole("textbox", { name: "Email" });
	expect(email).toBe(ref.current);
	expect(email).toHaveClass("baui-input", "recipient");
	expect(email).toBeRequired();
	await user.type(email, "team");
	expect(ref.current?.validity.typeMismatch).toBe(true);
	await user.keyboard("@example.org");
	expect(email).toBeValid();
	expect(ref.current?.value).toBe("team@example.org");
});
