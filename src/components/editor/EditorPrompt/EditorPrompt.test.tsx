import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import EditorPrompt from "./EditorPrompt";

const show = (props: Partial<ComponentProps<typeof EditorPrompt>> = {}) => {
	const events = { onCancel: vi.fn(), onRemove: vi.fn(), onSave: vi.fn() };
	render(
		<EditorPrompt
			inputMode="url"
			label="Address"
			placeholder="example.com"
			removeLabel="Remove"
			saveLabel="Save"
			start="/guide"
			{...events}
			{...props}
		/>,
	);
	return { ...events, field: screen.getByRole("textbox", { name: "Address" }) };
};

it("starts with what is there and saves on Enter without sending a form", () => {
	const { field, onCancel, onSave } = show();
	expect(field).toHaveValue("/guide");
	expect(field).toHaveAttribute("placeholder", "example.com");
	expect(field).toHaveAttribute("inputmode", "url");
	expect(field).not.toHaveFocus();
	fireEvent.change(field, { target: { value: "/prices" } });
	const enter = createEvent.keyDown(field, { key: "Enter" });
	fireEvent(field, enter);
	expect(enter.defaultPrevented).toBe(true);
	expect(onSave).toHaveBeenCalledExactlyOnceWith("/prices");
	expect(onCancel).not.toHaveBeenCalled();
});

it("saves and removes with its buttons, and gives up on Escape", () => {
	const { field, onCancel, onRemove, onSave } = show();
	fireEvent.click(screen.getByRole("button", { name: "Save" }));
	expect(onSave).toHaveBeenCalledExactlyOnceWith("/guide");
	fireEvent.click(screen.getByRole("button", { name: "Remove" }));
	expect(onRemove).toHaveBeenCalledOnce();
	const letter = createEvent.keyDown(field, { key: "a" });
	fireEvent(field, letter);
	expect(letter.defaultPrevented).toBe(false);
	expect(onCancel).not.toHaveBeenCalled();
	fireEvent.keyDown(field, { key: "Escape" });
	expect(onCancel).toHaveBeenCalledOnce();
	expect(screen.getByRole("button", { name: "Save" })).toHaveAttribute("data-variant", "primary");
	expect(screen.getByRole("button", { name: "Remove" })).toHaveAttribute("data-variant", "quiet");
});

it("leaves the keys alone while people compose a word", () => {
	const { field, onCancel, onSave } = show();
	for (const key of ["Enter", "Escape"]) {
		expect(fireEvent.keyDown(field, { isComposing: true, key })).toBe(true);
	}
	expect(onSave).not.toHaveBeenCalled();
	expect(onCancel).not.toHaveBeenCalled();
});

it("takes the caret without moving the page, and has nothing to remove at first", () => {
	const focus = vi.spyOn(HTMLElement.prototype, "focus");
	const { field } = show({ focused: true, onRemove: undefined });
	expect(field).toHaveFocus();
	expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
	expect(screen.queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
});
