import { type RefObject, type SyntheticEvent, useEffect, useRef } from "react";

export type CloseReason = "escape" | "outside" | "close";

type DialogRef = RefObject<HTMLDialogElement | null>;

// Older WebKit versions have no closedby attribute. Mirror a blocked Escape there, and light dismissal
// for modal dialogs only: a press outside a non-modal dialog never targets the dialog.
const emulates = (dialog: HTMLDialogElement, mode: "any" | "none") => {
	const native: Partial<HTMLDialogElement> = dialog;
	return native.closedBy === undefined && dialog.getAttribute("closedby") === mode;
};

// A backdrop press targets the dialog itself, outside its box. Like closedby, it must start
// and end there, so dragging a text selection out of a field keeps the dialog open.
const useLightDismiss = (dialogRef: DialogRef, dismiss: (dialog: HTMLDialogElement) => void) => {
	const dismissRef = useRef(dismiss);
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
		const release = (event: MouseEvent) => {
			if (dialog && pressed && outside(event)) {
				dismissRef.current(dialog);
			}
			pressed = false;
		};
		dialog?.addEventListener("mousedown", press);
		dialog?.addEventListener("click", release);
		return () => {
			dialog?.removeEventListener("mousedown", press);
			dialog?.removeEventListener("click", release);
		};
	}, [dialogRef]);
};

// Whether an event comes from a pointer press outside the dialog. The backdrop belongs to the dialog itself.
const usePressOutside = (dialogRef: DialogRef) => {
	const pressRef = useRef({ outside: false, time: 0 });
	useEffect(() => {
		const listening = new AbortController();
		const listen = (type: string, update: (event: Event) => Partial<typeof pressRef.current>) => {
			const handle = (event: Event) => {
				Object.assign(pressRef.current, update(event));
			};
			document.addEventListener(type, handle, { capture: true, signal: listening.signal });
		};
		listen("pointerdown", ({ target, timeStamp }) => {
			const dialog = dialogRef.current;
			const inside = target instanceof Node && target !== dialog && dialog?.contains(target) === true;
			return { outside: !inside, time: timeStamp };
		});
		listen("pointerup", ({ timeStamp }) => ({ time: timeStamp }));
		listen("pointercancel", () => ({ outside: false }));
		listen("keydown", () => ({ outside: false }));
		return () => {
			listening.abort();
		};
	}, [dialogRef]);
	// Browsers dismiss on the press, on its release or, after a tap, a moment later.
	return ({ timeStamp }: Event) => pressRef.current.outside && timeStamp - pressRef.current.time < 500;
};

/**
 * Tell why a dialog closes. Its close event doesn't say. A close request, such as Escape, and light dismissal
 * cancel first, and only light dismissal does so during a press outside. The rest closes without a cancel event.
 */
export const useClosing = (dialogRef: DialogRef) => {
	const lastRef = useRef<{ event?: Event; reason: CloseReason }>({ reason: "close" });
	const pressedOutside = usePressOutside(dialogRef);
	useLightDismiss(dialogRef, (dialog) => {
		lastRef.current = { reason: "outside" };
		dialog.close();
	});
	return {
		cancel: (event: SyntheticEvent<HTMLDialogElement>) => {
			if (emulates(event.currentTarget, "none")) {
				event.preventDefault();
			}
			const reason = pressedOutside(event.nativeEvent) ? "outside" : "escape";
			lastRef.current = { event: event.nativeEvent, reason };
		},
		takeReason: () => {
			const { event, reason } = lastRef.current;
			lastRef.current = { reason: "close" };
			// A prevented cancel left the dialog open, so something else closed it now.
			return event?.defaultPrevented === true ? "close" : reason;
		},
	};
};
