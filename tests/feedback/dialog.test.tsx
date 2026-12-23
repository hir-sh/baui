import { act, fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, expect, it, vi } from "vitest";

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

const at = (event: Event, timeStamp: number) => Object.defineProperty(event, "timeStamp", { value: timeStamp });

it("goes by the time since the press began or ended", () => {
	const { close, dialog } = open();
	const send = (type: string, time: number, target: Element = document.body) => {
		fireEvent(target, at(new Event(type, { bubbles: target !== dialog }), time));
	};
	// A back gesture right after the page loaded, before any press.
	send("cancel", 100, dialog);
	expect(close()).toEqual([false, "escape"]);
	for (const [released, cancelled, reason] of [
		[5000, 5001, "outside"],
		[5000, 5499, "outside"],
		[5000, 5500, "escape"],
	] as const) {
		send("pointerdown", 1000);
		send("pointerup", released);
		send("cancel", cancelled, dialog);
		expect(close()).toEqual([false, reason]);
	}
});

it("notices a press outside that the app keeps to itself", () => {
	const { cancel, close } = open();
	const button = screen.getByRole("button");
	button.addEventListener("pointerdown", (event) => {
		event.stopPropagation();
	});
	fireEvent.pointerDown(button);
	cancel();
	expect(close()).toEqual([false, "outside"]);
});

// jsdom has neither close() nor closedby, so the component dismisses the dialog itself.
const lightDismiss = () => {
	const close = vi.fn<(this: HTMLDialogElement) => void>();
	Object.assign(HTMLDialogElement.prototype, { close });
	return close;
};

afterEach(() => {
	Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
});

const outside = { clientX: 5, clientY: 5 };

it("dismisses only the inner of two dialogs, once, when React runs its effects twice", () => {
	const close = lightDismiss();
	render(
		<StrictMode>
			<Dialog aria-label="Order" closedby="any" defaultOpen>
				<Dialog aria-label="Refund" closedby="any" defaultOpen />
			</Dialog>
		</StrictMode>,
	);
	const refund = screen.getByRole("dialog", { name: "Refund" });
	fireEvent.mouseDown(refund, outside);
	fireEvent.click(refund, outside);
	expect(close.mock.contexts).toEqual([refund]);
});

it("needs a press on the backdrop for each dismissal", () => {
	const close = lightDismiss();
	render(<Dialog aria-label="Filters" closedby="any" defaultOpen />);
	const dialog = screen.getByRole("dialog");
	// This press began before the dialog opened.
	fireEvent.click(dialog, outside);
	expect(close).not.toHaveBeenCalled();
	fireEvent.mouseDown(dialog, outside);
	fireEvent.click(dialog, outside);
	fireEvent.click(dialog, outside);
	expect(close).toHaveBeenCalledOnce();
});
