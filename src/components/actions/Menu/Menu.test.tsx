import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import MenuItem from "@/components/actions/MenuItem";

import Menu from "./Menu";

const hidePopover = vi.fn();

// jsdom has no popover API and never displays a popover. Browser specs cover the native behavior.
const shown = document.createElement("style");
shown.textContent = "[popover] { display: grid }";

beforeEach(() => {
	HTMLElement.prototype.hidePopover = hidePopover;
	document.head.append(shown);
});

afterEach(() => {
	shown.remove();
});

const open = (menu: HTMLElement) => {
	fireEvent(menu, Object.assign(new Event("toggle"), { newState: "open", oldState: "closed" }));
};

const actions = (
	<>
		<MenuItem disabled>Duplicate</MenuItem>
		<MenuItem>Edit</MenuItem>
		<MenuItem checked>Pinned</MenuItem>
		<hr />
		<MenuItem variant="danger">Delete</MenuItem>
	</>
);

it("names an auto popover menu and keeps native props", () => {
	const ref = createRef<HTMLDivElement>();
	const { rerender } = render(
		<Menu ref={ref} aria-label="Order actions" className="row" id="actions">
			{actions}
		</Menu>,
	);
	const menu = screen.getByRole("menu", { name: "Order actions" });
	expect(menu).toBe(ref.current);
	expect(menu).toHaveClass("baui-menu", "row");
	expect(menu).toHaveAttribute("id", "actions");
	expect(menu).toHaveAttribute("popover", "auto");
	expect(menu).toHaveAttribute("tabindex", "-1");
	rerender(<Menu aria-label="Order actions" aria-labelledby="trigger" id="actions" popover="manual" />);
	expect(menu).toHaveAttribute("aria-labelledby", "trigger");
	expect(menu).toHaveAttribute("popover", "manual");
});

it("focuses the first enabled item when it opens and moves with arrows", async () => {
	const user = userEvent.setup();
	const onToggle = vi.fn();
	const onKeyDown = vi.fn();
	render(
		<Menu aria-label="Order actions" id="actions" onKeyDown={onKeyDown} onToggle={onToggle}>
			{actions}
		</Menu>,
	);
	const menu = screen.getByRole("menu");
	const item = (name: string) =>
		screen.queryByRole("menuitem", { name }) ?? screen.getByRole("menuitemcheckbox", { name });
	fireEvent(menu, Object.assign(new Event("toggle"), { newState: "closed", oldState: "open" }));
	expect(document.body).toHaveFocus();
	open(menu);
	expect(onToggle).toHaveBeenCalledTimes(2);
	expect(item("Edit")).toHaveFocus();
	await user.keyboard("{ArrowDown}");
	expect(item("Pinned")).toHaveFocus();
	await user.keyboard("{ArrowDown}{ArrowDown}");
	expect(item("Edit")).toHaveFocus();
	await user.keyboard("{ArrowUp}");
	expect(item("Delete")).toHaveFocus();
	await user.keyboard("{Home}");
	expect(item("Edit")).toHaveFocus();
	await user.keyboard("{End}");
	expect(item("Delete")).toHaveFocus();
	expect(fireEvent.keyDown(item("Delete"), { key: "ArrowLeft" })).toBe(true);
	expect(fireEvent.keyDown(item("Delete"), { key: "ArrowUp" })).toBe(false);
	expect(item("Pinned")).toHaveFocus();
	await user.keyboard("{ArrowDown}");
	expect(item("Delete")).toHaveFocus();
	// Browser and system shortcuts keep their meaning.
	for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
		expect(fireEvent.keyDown(item("Delete"), { key: "ArrowDown", [modifier]: true })).toBe(true);
		expect(item("Delete")).toHaveFocus();
	}
	expect(onKeyDown).toHaveBeenCalled();
	expect(hidePopover).not.toHaveBeenCalled();
	await user.keyboard("{Tab}");
	expect(hidePopover).toHaveBeenCalledOnce();
});

it("starts arrow keys from either end when the menu itself has focus", () => {
	render(
		<Menu aria-label="Order actions" id="actions">
			{actions}
		</Menu>,
	);
	const menu = screen.getByRole("menu");
	menu.focus();
	fireEvent.keyDown(menu, { key: "ArrowUp" });
	expect(screen.getByRole("menuitem", { name: "Delete" })).toHaveFocus();
	menu.focus();
	fireEvent.keyDown(menu, { key: "ArrowDown" });
	expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
});

it("jumps to the next enabled item that starts with a typed letter", async () => {
	const user = userEvent.setup();
	render(
		<Menu aria-label="Order actions" id="actions">
			{actions}
			<MenuItem>Émigré label</MenuItem>
		</Menu>,
	);
	const item = (name: string) => screen.getByRole("menuitem", { name });
	open(screen.getByRole("menu"));
	await user.keyboard("d");
	expect(item("Delete")).toHaveFocus();
	await user.keyboard("d");
	expect(item("Delete")).toHaveFocus();
	await user.keyboard("e");
	expect(item("Émigré label")).toHaveFocus();
	await user.keyboard("E");
	expect(item("Edit")).toHaveFocus();
	expect(fireEvent.keyDown(item("Edit"), { ctrlKey: true, key: "d" })).toBe(true);
	expect(fireEvent.keyDown(item("Edit"), { key: "x" })).toBe(true);
	expect(item("Edit")).toHaveFocus();
});

it("goes on from the focused item, and only for a letter", async () => {
	const user = userEvent.setup();
	render(
		<Menu aria-label="Order actions" id="actions">
			<MenuItem>Edit</MenuItem>
			<MenuItem>Email</MenuItem>
			<MenuItem>Delete</MenuItem>
			<MenuItem>Export</MenuItem>
		</Menu>,
	);
	const item = (name: string) => screen.getByRole("menuitem", { name });
	item("Email").focus();
	for (const key of ["Delete", "^", " "]) {
		expect(fireEvent.keyDown(item("Email"), { key }), `Key ${key}`).toBe(true);
		expect(item("Email")).toHaveFocus();
	}
	await user.keyboard("e");
	expect(item("Export")).toHaveFocus();
	screen.getByRole("menu").focus();
	await user.keyboard("e");
	expect(item("Edit")).toHaveFocus();
});

it("leaves the focus to a popup that opens inside it", () => {
	render(
		<Menu aria-label="Order actions" id="actions">
			{actions}
			{/* React only listens for toggle on elements with a popover attribute. */}
			<div data-testid="hint" popover="manual" />
		</Menu>,
	);
	open(screen.getByTestId("hint"));
	expect(document.body).toHaveFocus();
});

it("leaves the letters to a field that an app puts into it", async () => {
	const user = userEvent.setup();
	render(
		<Menu aria-label="Order actions" id="actions">
			<input aria-label="Find" />
			{actions}
		</Menu>,
	);
	const field = screen.getByRole("textbox", { name: "Find" });
	await user.type(field, "delete");
	expect(field).toHaveFocus();
	expect(field).toHaveValue("delete");
	await user.keyboard("{ArrowDown}");
	expect(screen.getByRole("menuitem", { name: "Edit" })).toHaveFocus();
});

it("finds the letter i on a device in Turkish too, where it has a capital of its own", async () => {
	const user = userEvent.setup();
	const lower = vi.spyOn(String.prototype, "toLocaleLowerCase").mockImplementation(function (this: string, locale) {
		return locale === undefined ? this.replaceAll("I", "ı").toLowerCase() : this.toLowerCase();
	});
	render(
		<Menu aria-label="Order actions" id="actions">
			<MenuItem>Import</MenuItem>
		</Menu>,
	);
	screen.getByRole("menu").focus();
	await user.keyboard("i");
	expect(screen.getByRole("menuitem", { name: "Import" })).toHaveFocus();
	lower.mockRestore();
});
