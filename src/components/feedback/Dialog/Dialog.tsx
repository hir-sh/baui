import {
	type ComponentPropsWithRef,
	type RefObject,
	type SyntheticEvent,
	useEffect,
	useImperativeHandle,
	useRef,
	useState,
} from "react";

import { classes } from "@/shared/classes";
import { chain, direct } from "@/shared/events";

type DialogProps = Omit<ComponentPropsWithRef<"dialog">, "open"> & {
	/** Controlled state. A modal dialog opens once scripts run and undoes a native change that onOpenChange does not apply. Without modal, this is the native open attribute. */
	open?: boolean | undefined;
	/** Initial state when open is not set. */
	defaultOpen?: boolean | undefined;
	/** Runs when a command, Escape, light dismissal or a dialog form opens or closes the dialog. */
	onOpenChange?: ((open: boolean) => void) | undefined;
	/** Open and defaultOpen use showModal, which keeps focus inside and the page inert. Otherwise they render the native open attribute. */
	modal?: boolean | undefined;
	/** Focus this element on opening instead of the first focusable element. */
	initialFocus?: RefObject<HTMLElement | null> | undefined;
	/** Focus this element after closing instead of the element focused before opening. */
	returnFocus?: RefObject<HTMLElement | null> | undefined;
};

// WebKit has no closedby attribute yet. Mirror a blocked Escape there, and light dismissal
// for modal dialogs only: a press outside a non-modal dialog never targets the dialog.
const emulates = (dialog: HTMLDialogElement, mode: "any" | "none") => {
	const native: Partial<HTMLDialogElement> = dialog;
	return native.closedBy === undefined && dialog.getAttribute("closedby") === mode;
};

const blockEscape = (event: SyntheticEvent<HTMLDialogElement>) => {
	if (emulates(event.currentTarget, "none")) {
		event.preventDefault();
	}
};

// A backdrop press targets the dialog itself, outside its box. Like closedby, it must start
// and end there, so dragging a text selection out of a field keeps the dialog open.
const useLightDismiss = (dialogRef: RefObject<HTMLDialogElement | null>) => {
	useEffect(() => {
		const dialog = dialogRef.current;
		const outside = ({ clientX: x, clientY: y, currentTarget, target }: MouseEvent) => {
			if (!(target instanceof HTMLDialogElement) || target !== currentTarget || !emulates(target, "any")) {
				return false;
			}
			const { bottom, left, right, top } = target.getBoundingClientRect();
			return x < left || x > right || y < top || y > bottom;
		};
		let pressed = false;
		const press = (event: MouseEvent) => {
			pressed = outside(event);
		};
		const dismiss = (event: MouseEvent) => {
			if (pressed && outside(event)) {
				dialog?.close();
			}
			pressed = false;
		};
		dialog?.addEventListener("mousedown", press);
		dialog?.addEventListener("click", dismiss);
		return () => {
			dialog?.removeEventListener("mousedown", press);
			dialog?.removeEventListener("click", dismiss);
		};
	}, [dialogRef]);
};

// Only showModal() makes a modal dialog, so a modal dialog follows its state here. Counting
// native changes reapplies an open prop the parent kept. A non-modal dialog renders the open
// attribute instead, where a native close sticks until the prop changes, as it always has.
const useOpenState = (
	dialogRef: RefObject<HTMLDialogElement | null>,
	{ changes, modal, shown }: { changes: number; modal: boolean; shown: boolean },
	initialFocus: RefObject<HTMLElement | null> | undefined,
) => {
	useEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog || !modal || dialog.open === shown) {
			return;
		}
		if (shown) {
			dialog.showModal();
			initialFocus?.current?.focus();
		} else {
			dialog.close();
		}
	}, [changes, dialogRef, initialFocus, modal, shown]);
};

/** Name with aria-labelledby and include a close action. Open with a show-modal command Button, or with modal and open or defaultOpen. */
const Dialog = ({
	className,
	defaultOpen = false,
	initialFocus,
	modal = false,
	onCancel,
	onClose,
	onOpenChange,
	onToggle,
	open,
	ref,
	returnFocus,
	...props
}: DialogProps) => {
	// Effects read the element from this ref. The caller's ref gets it before its own effects run.
	const dialogRef = useRef<HTMLDialogElement>(null);
	useImperativeHandle<HTMLDialogElement | null, HTMLDialogElement | null>(ref, () => dialogRef.current, []);
	const [state, setState] = useState(defaultOpen);
	const [changes, setChanges] = useState(0);
	const shown = open ?? state;
	useOpenState(dialogRef, { changes, modal, shown }, initialFocus);
	useLightDismiss(dialogRef);
	const change = (next: boolean) => {
		setState(next);
		setChanges((count) => count + 1);
		if (next !== open) {
			onOpenChange?.(next);
		}
	};
	return (
		<dialog
			{...props}
			ref={dialogRef}
			className={classes("baui-dialog", className)}
			open={modal ? undefined : shown}
			onCancel={chain(direct(blockEscape), onCancel)}
			onClose={chain(
				direct(() => {
					returnFocus?.current?.focus();
					change(false);
				}),
				onClose,
			)}
			onToggle={chain(
				direct((event) => {
					if (event.newState === "open") {
						initialFocus?.current?.focus();
						change(true);
					}
				}),
				onToggle,
			)}
		/>
	);
};

export default Dialog;
