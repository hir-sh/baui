import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import Button from "@/components/actions/Button";
import IconButton from "@/components/actions/IconButton";
import Link from "@/components/actions/Link";

import Tip from "./Tip";

// jsdom has no popover API. Browser specs cover what people see.
const native: Partial<HTMLElement> = HTMLElement.prototype;
const showPopover = vi.fn();
const hidePopover = vi.fn();

beforeEach(() => {
	showPopover.mockClear();
	hidePopover.mockClear();
	Object.assign(native, { hidePopover, showPopover });
});

afterEach(() => {
	vi.useRealTimers();
	delete native.showPopover;
	delete native.hidePopover;
});

const pointer = (target: Element, type: string, init: PointerEventInit = {}) => {
	fireEvent(target, new PointerEvent(type, { pointerType: "mouse", ...init }));
};
const touch = { pointerType: "touch" };
const tip = () => screen.getByRole("tooltip", { hidden: true });
const rest = (button: Element) => {
	pointer(button, "pointerdown", touch);
	vi.advanceTimersByTime(600);
};

const press = (button: Element, detail: number) => {
	const click = createEvent.click(button, { detail });
	fireEvent(button, click);
	return click.defaultPrevented;
};

it("describes a button and a link, after what the caller names", () => {
	render(
		<>
			<p id="scope">Order 2048.</p>
			<Button aria-describedby="scope" tip="Every piece is in the box">
				Pack
			</Button>
			<Link href="#labels" tip="Two pages">
				Labels
			</Link>
		</>,
	);
	expect(screen.getByRole("button", { name: "Pack" })).toHaveAccessibleDescription(
		"Order 2048. Every piece is in the box",
	);
	const link = screen.getByRole("link", { name: "Labels" });
	expect(link).toHaveAccessibleDescription("Two pages");
	expect(link).toHaveAttribute("aria-describedby", link.previousElementSibling?.id);
});

it("stays silent where it repeats the name of an icon", () => {
	const { rerender } = render(<IconButton aria-label="Notifications" count={4} tip="Notifications" />);
	const bell = screen.getByRole("button", { name: "Notifications 4" });
	expect(bell).not.toHaveAttribute("aria-describedby");
	expect(tip()).toHaveTextContent("Notifications");
	expect(tip().nextElementSibling).toBe(bell);
	expect(tip()).toHaveClass("baui-tooltip");
	expect(tip()).toHaveAttribute("data-side", "top");
	expect(tip()).toHaveAttribute("popover", "hint");
	rerender(<IconButton aria-label="Notifications" tip="Four new ones" />);
	expect(bell).toHaveAccessibleDescription("Four new ones");
	rerender(<IconButton aria-describedby="other" aria-label="Notifications" />);
	expect(screen.queryByRole("tooltip", { hidden: true })).toBeNull();
	expect(bell).toHaveAttribute("aria-describedby", "other");
});

it("follows the mouse from the control onto the tip and hides once it leaves both", () => {
	render(<Button tip="For the courier">Print</Button>);
	const button = screen.getByRole("button");
	pointer(button, "pointerenter");
	expect(showPopover).toHaveBeenCalledExactlyOnceWith({ source: button });
	pointer(button, "pointerleave", { relatedTarget: tip() });
	pointer(tip(), "pointerleave", { relatedTarget: button });
	expect(hidePopover).not.toHaveBeenCalled();
	pointer(button, "pointerleave", { relatedTarget: document.body });
	expect(hidePopover).toHaveBeenCalledOnce();
	expect(hidePopover.mock.contexts[0]).toBe(tip());
	pointer(tip(), "pointerleave", { relatedTarget: null });
	expect(hidePopover).toHaveBeenCalledTimes(2);
});

it("stays through a press of the mouse, however long, and runs the button", () => {
	vi.useFakeTimers();
	render(<Button tip="For the courier">Print</Button>);
	const button = screen.getByRole("button");
	expect(press(button, 1)).toBe(false);
	pointer(button, "pointerenter");
	pointer(button, "pointerdown");
	vi.advanceTimersByTime(1000);
	pointer(button, "pointerup");
	expect(showPopover).toHaveBeenCalledOnce();
	expect(hidePopover).not.toHaveBeenCalled();
	expect(press(button, 1)).toBe(false);
});

it("lets go of a control that loses its tip", () => {
	vi.useFakeTimers();
	const { rerender } = render(<Button tip="For the courier">Print</Button>);
	const [button, old] = [screen.getByRole("button"), tip()];
	rest(button);
	button.focus();
	rerender(<Button>Print</Button>);
	showPopover.mockClear();
	hidePopover.mockClear();
	expect(press(button, 1)).toBe(false);
	fireEvent.keyUp(button, { key: "Tab" });
	button.blur();
	pointer(button, "pointerenter");
	pointer(button, "pointerleave");
	pointer(old, "pointerleave");
	for (const type of ["pointerup", "pointercancel", "pointerleave"]) {
		rest(button);
		pointer(button, type, touch);
	}
	expect(showPopover).not.toHaveBeenCalled();
	expect(hidePopover).not.toHaveBeenCalled();
});

it("shows on keyboard focus until blur, also when the mouse leaves", async () => {
	const user = userEvent.setup();
	render(<Button tip="For the courier">Print</Button>);
	await user.tab();
	expect(showPopover).toHaveBeenCalledOnce();
	pointer(screen.getByRole("button"), "pointerleave");
	expect(hidePopover).not.toHaveBeenCalled();
	await user.tab();
	expect(hidePopover).toHaveBeenCalledOnce();
});

it("shows nothing for focus that a closing menu gives back, even with the next key", () => {
	render(<Button tip="For the courier">Print</Button>);
	const button = screen.getByRole("button");
	fireEvent.keyUp(button, { key: "Tab" });
	for (const key of ["Escape", "Enter", " "]) {
		button.focus();
		fireEvent.keyUp(button, { key });
		fireEvent.keyUp(button, { key: "ArrowDown" });
		button.blur();
	}
	expect(showPopover).not.toHaveBeenCalled();
	button.focus();
	fireEvent.keyUp(button, { key: "Tab" });
	expect(showPopover).toHaveBeenCalledOnce();
});

it("only holds its words while no control follows it", () => {
	const { unmount } = render(<Tip id="words">For the courier</Tip>);
	expect(tip()).toHaveTextContent("For the courier");
	unmount();
	expect(showPopover).not.toHaveBeenCalled();
});

it("stays away from a disabled button but not from one that only waits", () => {
	const pack = { children: "Pack", tip: "Two pieces are missing" };
	const { rerender } = render(<Button {...pack} disabled />);
	const button = screen.getByRole("button");
	pointer(button, "pointerenter");
	expect(showPopover).not.toHaveBeenCalled();
	rerender(<Button {...pack} aria-disabled />);
	pointer(button, "pointerenter");
	expect(showPopover).toHaveBeenCalledOnce();
});

it("runs the button on a tap and shows the tip while a finger rests on it", () => {
	vi.useFakeTimers();
	const onClick = vi.fn();
	render(
		<Button tip="For the courier" onClick={onClick}>
			Print
		</Button>,
	);
	const button = screen.getByRole("button");
	pointer(button, "pointerenter", touch);
	pointer(button, "pointerdown", touch);
	vi.advanceTimersByTime(200);
	pointer(button, "pointerup", touch);
	expect(press(button, 1)).toBe(false);
	vi.advanceTimersByTime(1000);
	expect(showPopover).not.toHaveBeenCalled();
	expect(onClick).toHaveBeenCalledOnce();

	rest(button);
	expect(showPopover).toHaveBeenCalledOnce();
	hidePopover.mockClear();
	pointer(button, "pointerup", touch);
	expect(hidePopover).toHaveBeenCalledOnce();
	expect(press(button, 1), "The press only asked for the tip").toBe(true);
	expect(onClick).toHaveBeenCalledOnce();
	expect(press(button, 1), "The next one counts").toBe(false);
	expect(onClick).toHaveBeenCalledTimes(2);

	// A finger that slid off sends no click. The next key press still counts.
	for (const type of ["pointerleave", "pointercancel"]) {
		rest(button);
		hidePopover.mockClear();
		pointer(button, type, touch);
		expect(hidePopover).toHaveBeenCalledOnce();
	}
	expect(press(button, 0)).toBe(false);
	expect(onClick).toHaveBeenCalledTimes(3);
	rest(button);
	pointer(button, "pointerleave", touch);
	pointer(button, "pointerdown", touch);
	expect(press(button, 1), "A tap after it counts too").toBe(false);
});

it("leaves a long press on a link to the browser and stops with the control", () => {
	vi.useFakeTimers();
	const { rerender, unmount } = render(
		<Link href="#labels" tip="Two pages">
			Labels
		</Link>,
	);
	pointer(screen.getByRole("link"), "pointerdown", touch);
	vi.advanceTimersByTime(1000);
	rerender(<Button tip="Two pages">Labels</Button>);
	pointer(screen.getByRole("button"), "pointerdown", touch);
	pointer(screen.getByRole("button"), "pointerdown", touch);
	unmount();
	vi.advanceTimersByTime(1000);
	expect(showPopover).not.toHaveBeenCalled();
});

it("keeps working in browsers without popovers", async () => {
	delete native.showPopover;
	delete native.hidePopover;
	const user = userEvent.setup();
	const failed = vi.fn();
	window.addEventListener("error", failed);
	render(<Button tip="For the courier">Print</Button>);
	await user.tab();
	await user.tab();
	window.removeEventListener("error", failed);
	expect(failed).not.toHaveBeenCalled();
	expect(tip()).toHaveTextContent("For the courier");
});
