import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import Dialog from "@/components/feedback/Dialog";

import DialogFrame from "./DialogFrame";

it("names and describes its dialog and leaves out an empty body", () => {
	const { rerender } = render(<Dialog description="We email the customer." heading="Ship?" id="ship" open />);
	const dialog = screen.getByRole("dialog", { name: "Ship?" });
	expect(dialog).toHaveAccessibleDescription("We email the customer.");
	expect(dialog).toHaveAttribute("aria-describedby", "ship-description");
	expect(dialog.querySelector(".baui-dialog-body")).toBeNull();
	rerender(
		<Dialog description="" heading="Ship?" id="ship" open>
			Two products
		</Dialog>,
	);
	expect(dialog).not.toHaveAttribute("aria-describedby");
	expect(screen.getByText("Two products")).toHaveClass("baui-dialog-body");
});

it("shows only the parts it gets and points the close button at the dialog", () => {
	const { container, rerender } = render(<DialogFrame footer="Done" target="filters" />);
	expect(container.querySelector(".baui-dialog-header")).toBeNull();
	expect(screen.getByText("Done")).toHaveClass("baui-dialog-footer");
	rerender(<DialogFrame actions="Mark all read" closeLabel="Close" target="filters" />);
	expect(screen.getByText("Mark all read")).toHaveClass("baui-dialog-actions");
	expect(screen.getByRole("button", { name: "Close" })).toHaveAttribute("commandfor", "filters");
	expect(screen.queryByRole("heading")).toBeNull();
	expect(container.querySelector(".baui-dialog-footer")).toBeNull();
});

it("starts at the first field of its form, but never at one below the visible part", () => {
	render(
		<Dialog closeLabel="Close" heading="Rename" open>
			<form>
				<input name="id" type="hidden" />
				<input aria-label="Name" />
			</form>
		</Dialog>,
	);
	const field = screen.getByRole("textbox", { name: "Name" });
	const open = () => fireEvent(screen.getByRole("dialog"), Object.assign(new Event("toggle"), { newState: "open" }));
	const place = vi.spyOn(field, "getBoundingClientRect").mockReturnValue(new DOMRect(0, -46, 200, 48));
	open();
	expect(field).not.toHaveFocus();
	// Everything else ends at 0 here. Less than a pixel below is only rounding.
	place.mockReturnValue(new DOMRect(0, -47.4, 200, 48));
	open();
	expect(field).toHaveFocus();
});
