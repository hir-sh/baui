import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps, SyntheticEvent } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import Dialog from "@/components/feedback/Dialog";

import DialogFrame from "./DialogFrame";

const close = vi.fn();
const requestClose = vi.fn();
const proto: Partial<HTMLDialogElement> = HTMLDialogElement.prototype;

beforeEach(() => {
	Object.assign(proto, { close, requestClose });
});

afterEach(() => {
	delete proto.close;
	delete proto.requestClose;
	vi.clearAllMocks();
});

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

/** A sheet of 300px, whose header CSS has made a handle or not. */
const sheet = (touchAction = "pinch-zoom", props: ComponentProps<typeof Dialog> = {}) => {
	render(<Dialog {...props} aria-label="Filters" closeLabel="Close" heading="Filters" open />);
	const dialog = screen.getByRole("dialog", { hidden: true, name: "Filters" });
	const style = Object.assign(document.createElement("i").style, { touchAction });
	vi.spyOn(globalThis, "getComputedStyle").mockReturnValue(style);
	vi.spyOn(dialog, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 500, 390, 300));
	return dialog;
};

type Finger = PointerEventInit & { on?: Element };

/** A finger on the title of the sheet, which starts at 500 and at the time 1000. */
const finger = (type: "Cancel" | "Down" | "Move" | "Up", y = 500, time = 1000, { on, ...init }: Finger = {}) => {
	const event = new PointerEvent(`pointer${type.toLowerCase()}`, {
		bubbles: true,
		clientY: y,
		isPrimary: true,
		pointerType: "touch",
		...init,
	});
	Object.defineProperty(event, "timeStamp", { value: time });
	fireEvent(on ?? screen.getByRole("heading", { hidden: true }), event);
};

it("follows the finger down, but not a finger that shakes or goes up", () => {
	const dialog = sheet();
	finger("Move", 600);
	expect(dialog.getAttribute("style")).toBeNull();
	finger("Down");
	finger("Move", 508);
	expect(dialog.style.translate).toBe("");
	expect(dialog.style.transition).toBe("");
	finger("Move", 549);
	expect(dialog.style.translate).toBe("0px 41px");
	expect(dialog.style.transition).toBe("none");
	finger("Move", 400);
	expect(dialog.style.translate).toBe("");
	expect(dialog.style.transition).toBe("");
});

it.each([
	{ closes: 0, how: "slowly and not a third of it", time: 3000, y: 608 },
	{ closes: 1, how: "slowly and more than a third of it", time: 3000, y: 609 },
	{ closes: 0, how: "for 100 ms and no more than 50px", time: 1100, y: 558 },
	{ closes: 1, how: "for 100 ms and more than 50px", time: 1100, y: 559 },
	{ closes: 0, how: "at once and no more than 24px", time: 1001, y: 532 },
	{ closes: 1, how: "at once and more than 24px", time: 1001, y: 533 },
])("asks to close $closes times when it is swiped $how", ({ closes, time, y }) => {
	const dialog = sheet();
	finger("Down");
	finger("Move", y);
	finger("Up", y, time);
	expect(requestClose).toHaveBeenCalledTimes(closes);
	expect(close).not.toHaveBeenCalled();
	// From where the finger left it, the sheet moves on or back with its own motion.
	expect(dialog.style.translate).toBe("");
	expect(dialog.style.transition).toBe("");
	finger("Up", 900, 5000);
	expect(requestClose).toHaveBeenCalledTimes(closes);
});

it.each([
	{ closes: 1, keeps: false },
	{ closes: 0, keeps: true },
])("asks in browsers without requestClose as well, and closes $closes times", ({ closes, keeps }) => {
	delete proto.requestClose;
	const onCancel = vi.fn((event: SyntheticEvent) => {
		if (keeps) {
			event.preventDefault();
		}
	});
	sheet("pinch-zoom", { onCancel });
	finger("Down");
	finger("Up", 700, 3000);
	expect(onCancel).toHaveBeenCalledTimes(1);
	expect(close).toHaveBeenCalledTimes(closes);
});

it.each([
	{ name: "By price", way: "" },
	{ name: "Really?", way: "" },
	{ name: "Sort", way: "0px 192px" },
])("moves by '$way' with a finger on '$name' in the header", ({ name, way }) => {
	const actions = (
		<>
			<button type="button">Sort</button>
			<div popover="auto">By price</div>
			<dialog>Really?</dialog>
		</>
	);
	const { style } = sheet("pinch-zoom", { actions });
	const on = screen.getByText(name);
	finger("Down", 500, 1000, { on });
	finger("Move", 700, 1100, { on });
	expect(style.translate).toBe(way);
});

it("stays when the browser takes the touch or a second finger comes", () => {
	const dialog = sheet();
	for (const stop of [
		() => {
			finger("Cancel");
		},
		() => {
			finger("Down", 500, 1100, { isPrimary: false });
		},
	]) {
		finger("Down");
		finger("Move", 700);
		expect(dialog.style.translate).toBe("0px 192px");
		stop();
		expect(dialog.style.translate).toBe("");
		finger("Move", 700);
		expect(dialog.style.translate).toBe("");
		finger("Up", 700, 3000);
	}
	expect(requestClose).not.toHaveBeenCalled();
});

it.each([
	{ init: { pointerType: "mouse" }, touchAction: "pinch-zoom", why: "a mouse" },
	{ init: {}, touchAction: "auto", why: "a header that is no handle" },
])("leaves $why alone", ({ init, touchAction }) => {
	const dialog = sheet(touchAction);
	finger("Down", 500, 1000, init);
	finger("Move", 700, 1100, init);
	expect(dialog.style.translate).toBe("");
	finger("Up", 700, 1200, init);
	expect(requestClose).not.toHaveBeenCalled();
});
