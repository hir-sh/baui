import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { Dialog } from "@/index";

const open = () => fireEvent(screen.getByRole("dialog"), Object.assign(new Event("toggle"), { newState: "open" }));

it("starts at its title when the app asks for it, also before a field", () => {
	const form = (
		<form>
			<input aria-label="Name" />
		</form>
	);
	const { rerender } = render(
		<Dialog closeLabel="Close" heading="Rename" initialFocus="title" open>
			{form}
		</Dialog>,
	);
	open();
	expect(screen.getByRole("heading", { name: "Rename" })).toHaveFocus();
	expect(screen.getByRole("heading", { name: "Rename" })).toHaveAttribute("tabindex", "-1");
	screen.getByRole("heading").blur();
	rerender(
		<Dialog aria-label="Rename" initialFocus="title" open>
			{form}
		</Dialog>,
	);
	open();
	expect(document.body, "Without a frame the browser decides").toHaveFocus();
});

it("leaves the title of a dialog inside it alone", () => {
	render(
		<Dialog aria-label="Order" initialFocus="title" open>
			<Dialog closeLabel="Close" heading="Rename">
				Text
			</Dialog>
		</Dialog>,
	);
	open();
	expect(document.body).toHaveFocus();
	expect(screen.getByText("Rename")).not.toHaveAttribute("tabindex");
});

it.each([
	{ body: 400, dialog: 500, field: 401, starts: true },
	{ body: 400, dialog: 500, field: 402, starts: false },
	{ body: 400, dialog: 500, field: 450, starts: false },
	{ body: 400, dialog: 300, field: 301, starts: true },
	{ body: 400, dialog: 300, field: 350, starts: false },
])("starts at a field that ends at $field in a body to $body and a dialog to $dialog: $starts", (ends) => {
	render(
		<Dialog closeLabel="Close" heading="Rename" open>
			<form>
				<input aria-label="Name" />
			</form>
		</Dialog>,
	);
	const dialog = screen.getByRole("dialog");
	const field = screen.getByRole("textbox", { name: "Name" });
	const endAt = (element: Element | null, end: number) =>
		vi.spyOn(element ?? dialog, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 200, end));
	endAt(dialog, ends.dialog);
	endAt(dialog.querySelector(".baui-dialog-body"), ends.body);
	endAt(field, ends.field);
	open();
	expect(document.activeElement === field).toBe(ends.starts);
});
