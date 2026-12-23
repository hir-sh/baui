import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { Dialog } from "@/index";

const open = () => {
	const onOpenChange = vi.fn();
	render(
		<>
			<button type="button">Orders</button>
			<Dialog aria-label="Import" defaultOpen onOpenChange={onOpenChange}>
				<input aria-label="Orders file" type="file" />
			</Dialog>
		</>,
	);
	const dialog = screen.getByRole("dialog");
	const cancel = (target: HTMLElement = dialog) => {
		act(() => {
			target.dispatchEvent(new Event("cancel", { bubbles: target !== dialog, cancelable: true }));
		});
	};
	// The browser closes the dialog on its own after a cancel event, or without one.
	const close = () => {
		act(() => {
			dialog.removeAttribute("open");
			dialog.dispatchEvent(new Event("close"));
		});
		return onOpenChange.mock.lastCall;
	};
	return { cancel, close, dialog, file: screen.getByLabelText("Orders file") };
};

it("reports a press outside or on the backdrop", () => {
	const { cancel, close, dialog } = open();
	for (const target of [screen.getByRole("button"), document, dialog]) {
		fireEvent.pointerDown(target);
		cancel();
		expect(close()).toEqual([false, "outside"]);
	}
});

it("reports a close request that no press outside explains", () => {
	const { cancel, close, dialog, file } = open();
	fireEvent.pointerDown(file);
	cancel();
	expect(close()).toEqual([false, "escape"]);
	const later = new Event("cancel");
	Object.defineProperty(later, "timeStamp", { value: later.timeStamp + 60_000 });
	const back = () => {
		fireEvent(dialog, later);
	};
	const escape = () => {
		fireEvent.keyDown(dialog, { key: "Escape" });
		cancel();
	};
	const swipe = () => {
		fireEvent.pointerCancel(document.body);
		cancel();
	};
	for (const request of [back, escape, swipe]) {
		fireEvent.pointerDown(document.body);
		fireEvent.pointerUp(document.body);
		request();
		expect(close()).toEqual([false, "escape"]);
	}
});

it("reports a plain close after a cancel event that did not close the dialog", () => {
	const { cancel, close, dialog, file } = open();
	expect(close()).toEqual([false, "close"]);
	// Someone left the file picker without a file.
	cancel(file);
	expect(close()).toEqual([false, "close"]);
	dialog.addEventListener(
		"cancel",
		(event) => {
			event.preventDefault();
		},
		{ once: true },
	);
	cancel();
	expect(close()).toEqual([false, "close"]);
	cancel();
	expect(close()).toEqual([false, "escape"]);
});
