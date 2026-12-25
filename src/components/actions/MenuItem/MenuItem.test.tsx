import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import MenuItem from "./MenuItem";

const hidePopover = vi.fn();

beforeEach(() => {
	// jsdom has no popover API. Browser specs cover closing and focus return.
	HTMLElement.prototype.hidePopover = hidePopover;
});

it("renders a menu action that keeps native button props", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLButtonElement>();
	const onClick = vi.fn();
	render(
		<MenuItem ref={ref} className="row" name="intent" value="archive" onClick={onClick}>
			Archive
		</MenuItem>,
	);
	const item = screen.getByRole("menuitem", { name: "Archive" });
	expect(item).toBe(ref.current);
	expect(item).toHaveClass("baui-menu-item", "row");
	expect(item).toHaveAttribute("type", "button");
	expect(item).toHaveAttribute("value", "archive");
	expect(item).not.toHaveAttribute("aria-checked");
	expect(item).not.toHaveAttribute("data-variant");
	expect(item.querySelector("svg")).toBeNull();
	await user.click(item);
	expect(onClick).toHaveBeenCalledOnce();
});

it("marks destructive and submitting items", () => {
	render(
		<MenuItem type="submit" variant="danger">
			Delete
		</MenuItem>,
	);
	const item = screen.getByRole("menuitem", { name: "Delete" });
	expect(item).toHaveAttribute("data-variant", "danger");
	expect(item).toHaveAttribute("type", "submit");
});

it("exposes checked options with a decorative check", () => {
	const { rerender } = render(<MenuItem checked>Show archived</MenuItem>);
	const item = screen.getByRole("menuitemcheckbox", { name: "Show archived" });
	expect(item).toBeChecked();
	expect(item.querySelector("svg.baui-icon.baui-menu-check")).toHaveAttribute("aria-hidden", "true");
	expect(item.querySelector("path")).toHaveAttribute("d", "m5 12.5 4.5 4.5L19 7.5");
	rerender(<MenuItem checked={false}>Show archived</MenuItem>);
	expect(item).not.toBeChecked();
	expect(item).toHaveAttribute("aria-checked", "false");
});

it("shows a shortcut at the end that only aria-keyshortcuts announces", () => {
	const { rerender } = render(
		<MenuItem aria-keyshortcuts="Control+P" shortcut="Ctrl P" checked>
			Print
		</MenuItem>,
	);
	const item = screen.getByRole("menuitemcheckbox", { name: "Print" });
	expect(item).toHaveAttribute("aria-keyshortcuts", "Control+P");
	expect(screen.getByText("Ctrl P")).toHaveClass("baui-kbd");
	const keys = screen.getByText("Ctrl P").parentElement;
	expect(keys).toHaveAttribute("aria-hidden", "true");
	expect(keys?.nextElementSibling).toHaveClass("baui-menu-check");
	rerender(<MenuItem>Print</MenuItem>);
	expect(screen.getByRole("menuitem", { name: "Print" }).childElementCount).toBe(0);
});

it("closes its menu after an action unless the action prevents it", async () => {
	const user = userEvent.setup();
	render(
		<div popover="auto">
			<MenuItem checked>Pinned</MenuItem>
			<MenuItem
				onClick={(event) => {
					event.preventDefault();
				}}
			>
				Keep open
			</MenuItem>
			<MenuItem>Edit</MenuItem>
		</div>,
	);
	const shown = document.createElement("style");
	shown.textContent = "[popover] { display: block }";
	document.head.append(shown);
	await user.click(screen.getByRole("menuitemcheckbox", { name: "Pinned" }));
	await user.click(screen.getByRole("menuitem", { name: "Keep open" }));
	expect(hidePopover).not.toHaveBeenCalled();
	await user.click(screen.getByRole("menuitem", { name: "Edit" }));
	expect(hidePopover).toHaveBeenCalledOnce();
	expect(hidePopover.mock.contexts[0]).toHaveAttribute("popover", "auto");
	shown.remove();
});
