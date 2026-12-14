import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Tooltip from "./Tooltip";

it("links optional help to each invoker without losing an existing description", () => {
	const ref = createRef<HTMLButtonElement>();
	render(
		<>
			<p id="scope">Orders.</p>
			<Tooltip ref={ref} aria-describedby="scope" className="metric" tip="Before tax.">
				Revenue
			</Tooltip>
			<Tooltip tip="After tax.">Net</Tooltip>
		</>,
	);
	const [hint] = screen.getAllByRole("tooltip", { hidden: true });
	expect.assert(hint);
	expect(hint).toHaveTextContent("Before tax.");
	expect(hint).toHaveClass("baui-tooltip");
	expect(hint).toHaveAttribute("popover", "hint");
	expect(hint.parentElement).toHaveClass("baui-hint");
	expect(ref.current).toHaveAttribute("popovertarget", hint.id);
	expect(ref.current).toHaveAttribute("type", "button");
	expect(ref.current).toHaveClass("baui-hint-trigger", "metric");
	expect(ref.current).toHaveAccessibleDescription("Orders. Before tax.");
	expect(screen.getByRole("button", { name: "Net" })).toHaveAccessibleDescription("After tax.");
});

const setup = () => {
	const { rerender } = render(<Tooltip tip="Last week">Compare</Tooltip>);
	const hint = screen.getByRole("tooltip", { hidden: true });
	const trigger = screen.getByRole("button");
	// jsdom has pointer events but no popover top layer.
	const showPopover = vi.fn();
	const hidePopover = vi.fn();
	Object.assign(hint, { hidePopover, showPopover });
	return { hidePopover, hint, rerender, showPopover, trigger };
};

it("stays visible on keyboard focus until blur even when the mouse leaves", async () => {
	const user = userEvent.setup();
	const { hidePopover, showPopover, trigger } = setup();
	await user.tab();
	expect(showPopover).toHaveBeenCalledWith({ source: trigger });
	fireEvent.pointerOut(trigger, { pointerType: "mouse" });
	expect(hidePopover).not.toHaveBeenCalled();
	await user.tab();
	expect(hidePopover).toHaveBeenCalledOnce();
});

it("allows the mouse to move onto the hint but ignores disabled triggers", () => {
	const { hidePopover, hint, rerender, showPopover, trigger } = setup();
	fireEvent.pointerOver(trigger, { pointerType: "mouse" });
	expect(showPopover).toHaveBeenCalledExactlyOnceWith({ source: trigger });
	showPopover.mockClear();
	fireEvent.pointerOut(trigger, { pointerType: "mouse", relatedTarget: hint });
	expect(hidePopover).not.toHaveBeenCalled();
	fireEvent.pointerOut(hint, { pointerType: "mouse" });
	expect(hidePopover).toHaveBeenCalledOnce();
	rerender(
		<Tooltip tip="Last week" disabled>
			Compare
		</Tooltip>,
	);
	fireEvent.pointerOver(trigger, { pointerType: "mouse" });
	expect(showPopover).not.toHaveBeenCalled();
});

it("leaves tapping to native activation without opening on pointer focus", () => {
	const { hidePopover, showPopover, trigger } = setup();
	fireEvent.pointerOver(trigger, { pointerType: "touch" });
	fireEvent.focusIn(trigger);
	fireEvent.pointerOut(trigger, { pointerType: "touch" });
	expect(showPopover).not.toHaveBeenCalled();
	expect(hidePopover).not.toHaveBeenCalled();
});

it("keeps the description readable without popover support", async () => {
	const user = userEvent.setup();
	render(<Tooltip tip="Last month">Period</Tooltip>);
	await user.tab();
	expect(screen.getByRole("button")).toHaveAccessibleDescription("Last month");
	await user.tab();
	expect(screen.getByRole("tooltip", { hidden: true })).toHaveTextContent("Last month");
});
