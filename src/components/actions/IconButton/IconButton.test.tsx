import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import IconButton from "./IconButton";

it("activates a named secondary action without submitting its form", async () => {
	const user = userEvent.setup();
	const submit = vi.fn();
	const dismiss = vi.fn();
	const ref = createRef<HTMLButtonElement>();
	render(
		<form onSubmit={submit}>
			<IconButton ref={ref} aria-label="Close" className="dismiss" onClick={dismiss}>
				×
			</IconButton>
		</form>,
	);
	const close = screen.getByRole("button", { name: "Close" });
	expect(ref.current).toBe(close);
	expect(close).toHaveClass("baui-icon-button", "baui-action", "dismiss");
	expect(close).toHaveAttribute("data-variant", "secondary");
	expect(close).toHaveTextContent("×");
	await user.click(close);
	expect(dismiss).toHaveBeenCalledOnce();
	expect(submit).not.toHaveBeenCalled();
});

it("allows a disabled destructive action", () => {
	render(<IconButton aria-label="Delete" variant="danger" disabled />);
	const remove = screen.getByRole("button", { name: "Delete" });
	expect(remove).toBeDisabled();
	expect(remove).toHaveAttribute("data-variant", "danger");
});
