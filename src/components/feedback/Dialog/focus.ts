import type { RefObject } from "react";

const fields =
	"form :is(input:not([type=hidden], [type=submit], [type=button], [type=reset]), select, textarea):enabled";

// The browser would start at the close button in the header. A field below the visible part would skip what stands
// above it, such as terms to read. On a small screen the body is longer than the dialog, which scrolls as a whole.
const firstField = (dialog: HTMLDialogElement) => {
	const body = dialog.querySelector(".baui-dialog-body");
	const field = body?.querySelector<HTMLElement>(fields);
	const end = (element: Element) => element.getBoundingClientRect().bottom;
	// What an app has focused in the body stays.
	if (!body || !field || body.contains(document.activeElement)) {
		return undefined;
	}
	// One pixel more, because the dialog may still grow into place and browsers round.
	return end(field) <= Math.min(end(body), end(dialog)) + 1 ? field : undefined;
};

// An outer dialog without a heading may hold another one with its own.
const titleOf = (dialog: HTMLDialogElement) => {
	const title = dialog.querySelector<HTMLElement>(":scope > .baui-dialog-header > .baui-heading");
	// It takes the focus here and stays out of the order of the Tab key.
	title?.setAttribute("tabindex", "-1");
	return title;
};

/** Moves the focus to where the dialog begins. */
export const focusStart = (
	dialog: HTMLDialogElement,
	initialFocus: RefObject<HTMLElement | null> | "title" | undefined,
) => {
	const chosen = initialFocus === "title" ? titleOf(dialog) : initialFocus?.current;
	(chosen ?? firstField(dialog))?.focus();
};
