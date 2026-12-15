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

it("names the action from visible text and shows progress without losing focus", async () => {
	const user = userEvent.setup();
	const refresh = vi.fn();
	render(
		<>
			<span id="refresh-label">Refresh orders</span>
			<IconButton aria-labelledby="refresh-label" loading onClick={refresh}>
				↻
			</IconButton>
		</>,
	);
	const button = screen.getByRole("button", { name: "Refresh orders" });
	expect(button).toHaveAttribute("aria-busy", "true");
	await user.click(button);
	expect(button).toHaveFocus();
	expect(refresh).not.toHaveBeenCalled();
});

it("adds a count to the name and hides it at zero", () => {
	const { rerender } = render(
		<IconButton aria-label="Notifications" count={4}>
			<svg />
		</IconButton>,
	);
	const bell = screen.getByRole("button", { name: "Notifications 4" });
	expect(bell.querySelector(".baui-icon-button-count")).toHaveTextContent("4");
	rerender(
		<IconButton aria-label="Notifications" count={0}>
			<svg />
		</IconButton>,
	);
	expect(bell).toHaveAccessibleName("Notifications");
	expect(bell).toHaveTextContent("");
	render(<span id="inbox">Inbox</span>);
	rerender(<IconButton aria-labelledby="inbox" count={12} />);
	expect(bell).toHaveAccessibleName("Inbox 12");
	expect(bell).not.toHaveAttribute("aria-label");
	rerender(<IconButton aria-label="Ignored" aria-labelledby="inbox" count={100} loading />);
	expect(bell).toHaveAccessibleName("Inbox 99+");
	expect(bell).toHaveTextContent("99+");
	rerender(<IconButton aria-label="Notifications" count={99} />);
	expect(bell).toHaveAccessibleName("Notifications 99");
});
