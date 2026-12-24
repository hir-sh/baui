import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { afterEach, expect, it, vi } from "vitest";

import Tooltip from "./Tooltip";

it("links optional help to each invoker without losing an existing description", () => {
	const ref = createRef<HTMLButtonElement>();
	render(
		<>
			<p id="scope">Orders.</p>
			<Tooltip ref={ref} aria-describedby="scope" className="metric" tip="Before tax.">
				Revenue
			</Tooltip>
			<Tooltip tip="After tax." variant="secondary">
				Net
			</Tooltip>
		</>,
	);
	const [hint] = screen.getAllByRole("tooltip", { hidden: true });
	expect.assert(hint);
	expect(hint).toHaveTextContent("Before tax.");
	expect(hint).toHaveClass("baui-tooltip");
	expect(hint).toHaveAttribute("popover", "hint");
	expect(hint).toHaveAttribute("data-side", "top");
	expect(hint.parentElement).toHaveClass("baui-hint");
	expect(ref.current).toHaveAttribute("popovertarget", hint.id);
	expect(ref.current).toHaveAttribute("type", "button");
	expect(ref.current).toHaveClass("baui-hint-trigger", "metric");
	expect(ref.current).toHaveAttribute("data-variant", "quiet");
	expect(ref.current).toHaveAccessibleDescription("Orders. Before tax.");
	const net = screen.getByRole("button", { name: "Net" });
	expect(net).toHaveAccessibleDescription("After tax.");
	expect(net).toHaveAttribute("data-variant", "secondary");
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

const native: Partial<HTMLElement> = HTMLElement.prototype;
const stubPopover = () => {
	const showPopover = vi.fn();
	const hidePopover = vi.fn();
	Object.assign(native, { hidePopover, showPopover });
	return { hidePopover, showPopover };
};

afterEach(() => {
	delete native.showPopover;
	delete native.hidePopover;
});

const toggle = (hint: HTMLElement, newState: "open" | "closed") => {
	fireEvent(hint, Object.assign(new Event("toggle"), { newState }));
};

it("follows the open prop, reports only native changes and undoes ignored ones", () => {
	const { hidePopover, showPopover } = stubPopover();
	const onOpenChange = vi.fn();
	const view = (open: boolean) => (
		<Tooltip open={open} side="bottom" tip={<strong>After tax</strong>} onOpenChange={onOpenChange}>
			Total
		</Tooltip>
	);
	const { rerender } = render(view(true));
	const hint = screen.getByRole("tooltip", { hidden: true });
	const trigger = screen.getByRole("button", { name: "Total" });
	expect(showPopover).toHaveBeenCalledExactlyOnceWith({ source: trigger });
	expect(hint).toHaveAttribute("data-side", "bottom");
	expect(trigger).toHaveAccessibleDescription("After tax");
	toggle(hint, "open");
	rerender(view(true));
	expect(showPopover).toHaveBeenCalledOnce();
	expect(onOpenChange).not.toHaveBeenCalled();
	rerender(view(false));
	expect(hidePopover).toHaveBeenCalledOnce();
	toggle(hint, "closed");
	expect(onOpenChange).not.toHaveBeenCalled();
	toggle(hint, "open");
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
	// The parent kept open false, so the tip hides again.
	expect(hidePopover).toHaveBeenCalledTimes(2);
});

it("keeps its own state when something inside the tip opens or closes", () => {
	const { hidePopover } = stubPopover();
	const onOpenChange = vi.fn();
	render(
		<Tooltip tip={<span data-testid="inner" popover="manual" />} open onOpenChange={onOpenChange}>
			Total
		</Tooltip>,
	);
	toggle(screen.getByRole("tooltip", { hidden: true }), "open");
	toggle(screen.getByTestId("inner"), "closed");
	expect(onOpenChange).not.toHaveBeenCalled();
	expect(hidePopover).not.toHaveBeenCalled();
});

it("shows by default until a native change hides it", () => {
	const { hidePopover, showPopover } = stubPopover();
	const onOpenChange = vi.fn();
	render(
		<Tooltip tip="Paid orders only" defaultOpen onOpenChange={onOpenChange}>
			Revenue
		</Tooltip>,
	);
	const hint = screen.getByRole("tooltip", { hidden: true });
	expect(showPopover).toHaveBeenCalledOnce();
	toggle(hint, "open");
	toggle(hint, "closed");
	expect(onOpenChange).toHaveBeenLastCalledWith(false);
	expect(onOpenChange).toHaveBeenCalledTimes(2);
	expect(hidePopover).not.toHaveBeenCalled();
	expect(showPopover).toHaveBeenCalledOnce();
});
