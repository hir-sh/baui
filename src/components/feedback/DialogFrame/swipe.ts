import { type PointerEvent, useRef } from "react";

type Press = PointerEvent<HTMLElement>;

interface Swipe {
	sheet: HTMLDialogElement;
	time: number;
	y: number;
}

// Less is a finger that shakes during a tap.
const slop = 8;

/** On a phone, CSS makes the header the handle of its sheet and leaves the touches there to this. */
const sheetOf = ({ currentTarget: header, target }: Press) => {
	const sheet = getComputedStyle(header).touchAction === "pinch-zoom" ? header.closest("dialog") : null;
	// React also hands over the touches in a menu or a dialog that a button of the header opens.
	return target instanceof Element && target.closest("dialog, [popover]") === sheet ? sheet : null;
};

// The sheet follows the finger at once. Without a way it goes back to the motion it has for opening and closing.
const pull = (sheet: HTMLElement, way: number) => {
	sheet.style.transition = way > 0 ? "none" : "";
	sheet.style.translate = way > 0 ? `0 ${String(way)}px` : "";
};

/** A third of the sheet is far enough, or less with a quick flick. */
const isFar = (sheet: HTMLElement, way: number, time: number) =>
	way > Math.min(sheet.getBoundingClientRect().height / 3, Math.max(24, time / 2));

// Unlike close(), this asks the app first, which may want to keep what people wrote. Older WebKit versions have no
// requestClose, so there it asks with the same event.
const dismiss = (sheet: HTMLDialogElement) => {
	const native: Partial<HTMLDialogElement> = sheet;
	if (native.requestClose) {
		sheet.requestClose();
	} else if (sheet.dispatchEvent(new Event("cancel", { cancelable: true }))) {
		sheet.close();
	}
};

/** Lets people swipe a sheet down by its header to close it. A finger keeps its events on the header, wherever it goes. */
export const useSwipe = () => {
	const swipeRef = useRef<Swipe>(undefined);
	const wayOf = ({ clientY }: Press, { y }: Swipe) => Math.max(0, clientY - y - slop);
	const end = () => {
		const swipe = swipeRef.current;
		swipeRef.current = undefined;
		if (swipe) {
			pull(swipe.sheet, 0);
		}
		return swipe;
	};
	return {
		onPointerCancel: end,
		onPointerDown: (event: Press) => {
			const sheet = event.isPrimary && event.pointerType === "touch" ? sheetOf(event) : null;
			// A second finger zooms, so it ends the swipe.
			end();
			swipeRef.current = sheet ? { sheet, time: event.timeStamp, y: event.clientY } : undefined;
		},
		onPointerMove: (event: Press) => {
			const swipe = swipeRef.current;
			if (swipe) {
				pull(swipe.sheet, wayOf(event, swipe));
			}
		},
		onPointerUp: (event: Press) => {
			const swipe = end();
			if (swipe && isFar(swipe.sheet, wayOf(event, swipe), event.timeStamp - swipe.time)) {
				dismiss(swipe.sheet);
			}
		},
	};
};
