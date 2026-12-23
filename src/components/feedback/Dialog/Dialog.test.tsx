import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef, useEffect, useRef } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import Dialog from "./Dialog";

// jsdom has no top layer. Mirror the native open state and its close event.
const showModal = vi.fn(function (this: HTMLDialogElement) {
	this.setAttribute("open", "");
});
const show = vi.fn(function (this: HTMLDialogElement) {
	this.setAttribute("open", "");
});
const close = vi.fn(function (this: HTMLDialogElement) {
	this.removeAttribute("open");
	this.dispatchEvent(new Event("close"));
});
const proto: Partial<HTMLDialogElement> = HTMLDialogElement.prototype;

beforeEach(() => {
	Object.assign(proto, { close, show, showModal });
});

afterEach(() => {
	delete proto.close;
	delete proto.show;
	delete proto.showModal;
	delete proto.closedBy;
	show.mockClear();
	showModal.mockClear();
	close.mockClear();
});

const toggle = (dialog: HTMLElement, newState: "open" | "closed") => {
	fireEvent(dialog, Object.assign(new Event("toggle"), { newState, oldState: "closed" }));
};

// A dialog form or Escape closes the dialog without asking React.
const closeNatively = (dialog: HTMLElement) => {
	act(() => {
		dialog.removeAttribute("open");
		dialog.dispatchEvent(new Event("close"));
	});
};

it("hands the dialog to the caller's ref before the caller's effects run", () => {
	const seen: (HTMLDialogElement | null)[] = [];
	const Caller = () => {
		const ref = useRef<HTMLDialogElement>(null);
		useEffect(() => {
			seen.push(ref.current);
		}, []);
		return <Dialog ref={ref} aria-label="Plan" />;
	};
	render(<Caller />);
	expect(seen).toEqual([screen.getByRole("dialog", { hidden: true })]);
});

it("exposes the native dialog to its caller and uses a visible title", () => {
	const ref = createRef<HTMLDialogElement>();
	render(
		<Dialog ref={ref} aria-labelledby="heading" className="export" open>
			<h2 id="heading">Export report</h2>
		</Dialog>,
	);
	const dialog = screen.getByRole("dialog", { name: "Export report" });
	expect(ref.current).toBe(dialog);
	expect(ref.current?.open).toBe(true);
	expect(dialog).toHaveClass("baui-dialog", "export");
	expect(showModal).not.toHaveBeenCalled();
	expect(close).not.toHaveBeenCalled();
});

it("follows the open prop as a modal, reports changes the user makes and keeps the prop", () => {
	const onOpenChange = vi.fn();
	const view = (open: boolean) => (
		<Dialog aria-label="Refund" open={open} modal onOpenChange={onOpenChange}>
			<button type="button">Refund</button>
		</Dialog>
	);
	const { rerender } = render(view(true));
	const dialog = screen.getByRole("dialog", { hidden: true });
	expect(showModal).toHaveBeenCalledOnce();
	expect(dialog).toHaveAttribute("open");
	rerender(view(true));
	expect(showModal).toHaveBeenCalledOnce();
	rerender(view(false));
	expect(close).toHaveBeenCalledOnce();
	expect(dialog).not.toHaveAttribute("open");
	rerender(view(true));
	toggle(dialog, "open");
	expect(onOpenChange).not.toHaveBeenCalled();
	closeNatively(dialog);
	expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false, "close");
	expect(showModal).toHaveBeenCalledTimes(3);
	expect(dialog).toHaveAttribute("open");
});

it("opens by default, moves focus as asked and remembers native changes", () => {
	const onOpenChange = vi.fn();
	const onClose = vi.fn();
	const onToggle = vi.fn();
	const first = createRef<HTMLInputElement>();
	const back = createRef<HTMLButtonElement>();
	render(
		<>
			<button ref={back} type="button">
				Orders
			</button>
			<Dialog
				aria-label="Note"
				initialFocus={first}
				returnFocus={back}
				defaultOpen
				modal
				onClose={onClose}
				onOpenChange={onOpenChange}
				onToggle={onToggle}
			>
				<button type="button">Close</button>
				<input ref={first} aria-label="Note" />
			</Dialog>
		</>,
	);
	const dialog = screen.getByRole<HTMLDialogElement>("dialog", { hidden: true });
	expect(showModal).toHaveBeenCalledOnce();
	expect(first.current).toHaveFocus();
	act(() => {
		dialog.close();
	});
	expect(back.current).toHaveFocus();
	expect(onOpenChange).toHaveBeenLastCalledWith(false, "close");
	expect(onClose).toHaveBeenCalledOnce();
	back.current?.blur();
	act(() => {
		dialog.setAttribute("open", "");
		toggle(dialog, "open");
	});
	expect(first.current).toHaveFocus();
	expect(onOpenChange).toHaveBeenLastCalledWith(true);
	expect(onToggle).toHaveBeenCalledOnce();
	toggle(dialog, "closed");
	expect(onOpenChange).toHaveBeenCalledTimes(2);
	expect(showModal).toHaveBeenCalledOnce();
});

it("lets a native close stick on a non-modal dialog, as the open attribute always has", () => {
	render(<Dialog aria-label="Later" />);
	expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("open");
	const onOpenChange = vi.fn();
	const { rerender } = render(<Dialog aria-label="Help" open onOpenChange={onOpenChange} />);
	const dialog = screen.getByRole("dialog", { name: "Help" });
	expect(dialog).toHaveAttribute("open");
	closeNatively(dialog);
	expect(onOpenChange).toHaveBeenLastCalledWith(false, "close");
	expect(dialog).not.toHaveAttribute("open");
	rerender(<Dialog aria-label="Help" open={false} onOpenChange={onOpenChange} />);
	rerender(<Dialog aria-label="Help" open onOpenChange={onOpenChange} />);
	expect(dialog).toHaveAttribute("open");
	expect(show).not.toHaveBeenCalled();
	expect(showModal).not.toHaveBeenCalled();
	expect(close).not.toHaveBeenCalled();
});

const box = { bottom: 110, height: 100, left: 10, right: 110, top: 10, width: 100, x: 10, y: 10 };

it("dismisses on a backdrop click only where closedby is missing", () => {
	const onClick = vi.fn();
	const onOpenChange = vi.fn();
	const { rerender } = render(
		<Dialog aria-label="Filters" closedby="any" defaultOpen onClick={onClick} onOpenChange={onOpenChange}>
			<button type="button">Apply</button>
		</Dialog>,
	);
	const dialog = screen.getByRole("dialog", { hidden: true });
	dialog.getBoundingClientRect = () => ({ ...box, toJSON: () => box });
	const inside = [
		[50, 50],
		[10, 50],
		[110, 50],
		[50, 10],
		[50, 110],
	];
	for (const [clientX, clientY] of inside) {
		fireEvent.mouseDown(dialog, { clientX, clientY });
		fireEvent.click(dialog, { clientX, clientY });
	}
	// A selection dragged from a field onto the backdrop also ends in a click there.
	fireEvent.mouseDown(dialog, { clientX: 50, clientY: 50 });
	fireEvent.click(dialog, { clientX: 0, clientY: 0 });
	fireEvent.click(screen.getByRole("button", { hidden: true }), { clientX: 200, clientY: 200 });
	expect(close).not.toHaveBeenCalled();
	expect(onClick).toHaveBeenCalledTimes(7);
	for (const [clientX, clientY] of [
		[9, 50],
		[111, 50],
		[50, 9],
		[50, 111],
	]) {
		dialog.setAttribute("open", "");
		fireEvent.mouseDown(dialog, { clientX, clientY });
		fireEvent.click(dialog, { clientX, clientY });
	}
	expect(close).toHaveBeenCalledTimes(4);
	expect(onOpenChange).toHaveBeenCalledWith(false, "outside");
	const pressBackdrop = () => {
		fireEvent.mouseDown(dialog, { clientX: 0, clientY: 0 });
		fireEvent.click(dialog, { clientX: 0, clientY: 0 });
	};
	rerender(<Dialog aria-label="Filters" closedby="closerequest" />);
	pressBackdrop();
	Object.assign(proto, { closedBy: "any" });
	rerender(<Dialog aria-label="Filters" closedby="any" />);
	pressBackdrop();
	expect(close).toHaveBeenCalledTimes(4);
});

it("keeps Escape from closing when closedby is none and the browser lacks it", () => {
	const onCancel = vi.fn();
	const { rerender } = render(<Dialog aria-label="Upload" closedby="none" onCancel={onCancel} />);
	const dialog = screen.getByRole("dialog", { hidden: true });
	const cancel = () => {
		const event = new Event("cancel", { cancelable: true });
		dialog.dispatchEvent(event);
		return event.defaultPrevented;
	};
	expect(cancel()).toBe(true);
	expect(onCancel).toHaveBeenCalledOnce();
	rerender(<Dialog aria-label="Upload" closedby="any" />);
	expect(cancel()).toBe(false);
	Object.assign(proto, { closedBy: "none" });
	rerender(<Dialog aria-label="Upload" closedby="none" />);
	expect(cancel()).toBe(false);
});

it("stays as it is when a dialog inside it cancels, closes or opens", () => {
	const onOpenChange = vi.fn();
	const view = (open: boolean) => (
		<Dialog aria-label="Order" closedby="none" open={open} modal onOpenChange={onOpenChange}>
			<Dialog aria-label="Refund" />
		</Dialog>
	);
	const { rerender } = render(view(true));
	const inner = screen.getByLabelText("Refund");
	expect(fireEvent(inner, new Event("cancel", { cancelable: true }))).toBe(true);
	closeNatively(inner);
	rerender(view(false));
	toggle(inner, "open");
	expect(onOpenChange).not.toHaveBeenCalled();
});
