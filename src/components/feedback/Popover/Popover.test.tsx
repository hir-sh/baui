import { fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Popover from "./Popover";

it("defaults to light dismissal and allows manual control", () => {
	const { rerender } = render(
		<Popover aria-label="Notifications" className="updates" id="messages">
			No messages
		</Popover>,
	);
	const panel = screen.getByLabelText("Notifications");
	expect(panel).not.toBeVisible();
	expect(panel).toHaveClass("baui-popover", "updates");
	expect(panel).toHaveAttribute("id", "messages");
	expect(panel).toHaveAttribute("popover", "auto");
	expect(panel).toHaveTextContent("No messages");
	rerender(<Popover id="messages" popover="manual" />);
	expect(panel).toHaveAttribute("popover", "manual");
});

const toggle = (panel: HTMLElement, newState: "open" | "closed") => {
	fireEvent(
		panel,
		Object.assign(new Event("toggle"), { newState, oldState: newState === "open" ? "closed" : "open" }),
	);
};

it("follows open from state and reports every change", () => {
	const onOpenChange = vi.fn();
	const onToggle = vi.fn();
	const { rerender } = render(
		<Popover aria-label="Filters" id="filters" onOpenChange={onOpenChange} onToggle={onToggle} />,
	);
	const panel = screen.getByLabelText("Filters");
	const togglePopover = vi.fn();
	Object.assign(panel, { togglePopover });
	rerender(<Popover aria-label="Filters" id="filters" open onOpenChange={onOpenChange} onToggle={onToggle} />);
	expect(togglePopover).toHaveBeenLastCalledWith(true);
	toggle(panel, "open");
	expect(onOpenChange).toHaveBeenLastCalledWith(true);
	toggle(panel, "closed");
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	expect(onToggle).toHaveBeenCalledTimes(2);
	rerender(<Popover aria-label="Filters" id="filters" open={false} onOpenChange={onOpenChange} />);
	expect(togglePopover).toHaveBeenLastCalledWith(false);
	rerender(<Popover aria-label="Filters" id="filters" />);
	expect(togglePopover).toHaveBeenCalledTimes(2);
	toggle(panel, "open");
	expect(onOpenChange).toHaveBeenCalledTimes(2);
});

it("passes the panel to object and callback refs", () => {
	const objectRef = createRef<HTMLElement>();
	const callbackRef = vi.fn();
	const { rerender } = render(<Popover ref={objectRef} aria-label="Help" id="help" />);
	const panel = screen.getByLabelText("Help");
	expect(objectRef.current).toBe(panel);
	rerender(<Popover ref={callbackRef} aria-label="Help" id="help" />);
	expect(callbackRef).toHaveBeenLastCalledWith(panel);
	expect(objectRef.current).toBeNull();
});
