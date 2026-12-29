import { useDeferredValue, useEffect, useState } from "react";

const modals = () => Array.from(document.querySelectorAll("dialog[open]")).filter((dialog) => dialog.matches(":modal"));

// A manual popover covers the dialog and stays out of its layout and scrolling. Being inside keeps it from being inert.
const mount = (dialog: Element, change: (layer: Element) => void) => {
	const layer = document.createElement("div");
	const native: Partial<HTMLElement> = layer;
	const show = () => {
		native.showPopover?.();
		change(layer);
	};
	layer.className = "baui-toast-layer";
	dialog.append(layer);
	if (native.showPopover) {
		layer.setAttribute("popover", "manual");
	}
	try {
		show();
	} catch {
		// A dialog opened from a menu closes it first, and until then the browser refuses to show another popover.
		setTimeout(() => {
			if (layer.isConnected) {
				show();
			}
		});
	}
	return layer;
};

// Keep one layer inside the modal dialog on top and report each one once it shows.
const watch = (change: (layer: Element | undefined) => void) => {
	let layer: Element | undefined;
	// In the order they opened, which can differ from their order in the page.
	let open: Element[] = [];
	const follow = (_: unknown, observer: MutationObserver) => {
		const now = modals();
		open = [...open.filter((dialog) => now.includes(dialog)), ...now.filter((dialog) => !open.includes(dialog))];
		const top = open.at(-1);
		// An open dialog can also leave the page as it is, or have its content replaced.
		observer.observe(document, { attributeFilter: ["open"], childList: top !== undefined, subtree: true });
		if (layer?.parentElement !== top) {
			layer?.remove();
			layer = top && mount(top, change);
			if (!layer) {
				change(undefined);
			}
		}
	};
	const observer = new MutationObserver(follow);
	// Hidden and shown again by an Activity, the Toast still points at the layer that left with the last watch.
	change(undefined);
	follow([], observer);
	return () => {
		observer.disconnect();
		layer?.remove();
	};
};

/**
 * An element inside the modal dialog on top, for as long as one is open. The dialog covers the page and makes it
 * inert, so a message there could neither be seen nor pressed. Settled is false for the render that moves the
 * message, which leaves its new live region empty at first. Screen readers announce what enters it afterwards.
 */
export const useLayer = () => {
	const [layer, setLayer] = useState<Element>();
	useEffect(() => watch(setLayer), []);
	return { layer, settled: useDeferredValue(layer) === layer };
};
