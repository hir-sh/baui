import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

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
