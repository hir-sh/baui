import type { MouseEvent, PointerEvent } from "react";

// What takes a press itself. The cells of checkboxes and actions do so too, or a near miss would open the row.
const controls =
	'a, button, input, select, textarea, label, summary, audio, video, dialog, [contenteditable], [tabindex], [popover], [data-cell="select"], [data-cell="actions"], [data-cell="detail"]';

const isOpen = (panel: HTMLElement) => "hidePopover" in panel && panel.matches(":popover-open");

/** Whether a menu or popover is open, which the press only closes. */
export const closesPopover = ({ currentTarget }: PointerEvent) =>
	Array.from(currentTarget.ownerDocument.querySelectorAll<HTMLElement>('[popover]:not([popover="manual"])')).some(
		isOpen,
	);

// People mark text in a row to copy it.
const marksText = (row: Element) => {
	const selection = row.ownerDocument.getSelection();
	return selection !== null && !selection.isCollapsed && row.contains(selection.focusNode);
};

// The table itself and the area around it can take focus too.
const isControl = (table: Element, target: Element) => {
	const control = target.closest(controls);
	return control !== null && control !== table && table.contains(control);
};

// React also reports presses in a dialog that a row shows elsewhere on the page.
const rowOf = ({ currentTarget: table, defaultPrevented, target }: MouseEvent) => {
	const ours = !defaultPrevented && target instanceof Element && table.contains(target);
	return ours && !isControl(table, target) ? target.closest("tbody > tr") : null;
};

// Safari forgets the keys of a press that a script passes on, so the row opens the new tab itself. Firefox marks the cell
// pressed with such a key, and that mark would look like marked text at the next press.
const openTab = (link: HTMLAnchorElement) => {
	open(link.href, "_blank", "noopener");
	link.ownerDocument.getSelection()?.removeAllRanges();
};

const passOn = (target: Element, { altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) => {
	target.dispatchEvent(
		new globalThis.MouseEvent("click", { altKey, bubbles: true, cancelable: true, ctrlKey, metaKey, shiftKey }),
	);
};

const wantsTab = ({ ctrlKey, metaKey }: MouseEvent) => ctrlKey || metaKey;

// What names the row, unless the press only marks text.
const targetOf = (event: MouseEvent) => {
	const row = rowOf(event);
	return row && (wantsTab(event) || !marksText(row)) ? row.querySelector(":scope > th :is(a[href], button)") : null;
};

/** Passes a press in a row on to the link or button in its row header. With a held key a link opens in a new tab. */
export const pressRow = (event: MouseEvent) => {
	const target = targetOf(event);
	if (target instanceof HTMLAnchorElement && (wantsTab(event) || event.shiftKey)) {
		openTab(target);
	} else if (target) {
		passOn(target, event);
	}
};
