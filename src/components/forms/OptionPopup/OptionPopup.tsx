import { Fragment, type HTMLAttributes, type ReactNode, useCallback, useEffect, useRef } from "react";

import { isGroup, type OptionGroup } from "@/shared/options";

interface OptionPopupProps<T> {
	/** Id of the active option, which scrolls into view. */
	active: string | undefined;
	/** Wraps the rows in a list of their own, open or closed. */
	children: (rows: ReactNode) => ReactNode;
	entries: readonly (T | OptionGroup<T>)[];
	/** One option as a row. */
	row: (option: T) => ReactNode;
	/** Role, name and id that turn the surface itself into the list. */
	list?: HTMLAttributes<HTMLDivElement>;
	/** Text below the options, such as "Loading cities…". The field announces it, so screen readers skip this copy. */
	message: string | undefined;
	open: boolean;
	/** The text that found the options. The best matches for another text stand at the top. */
	query: string;
}

// The field owns the keyboard, so pressing an option, the edge or the scroll bar leaves focus there.
const keepFocus = (event: Event) => {
	event.preventDefault();
};

// A drawer, a dialog or a scrolling table would cut off a list inside it, so the open list becomes a popover in the
// top layer. Browsers that cannot anchor it to the field there keep it in place below the field. The attribute comes
// and goes with the open list, because it hides the element wherever popovers cannot open. React calls the cleanup
// instead of passing null.
const lift = (list: HTMLDivElement) => {
	list.addEventListener("mousedown", keepFocus);
	if ("showPopover" in list && CSS.supports("anchor-scope: all")) {
		list.popover = "manual";
		list.showPopover();
	}
	return () => {
		list.removeEventListener("mousedown", keepFocus);
		list.popover = null;
	};
};

// No key reaches a heading or a disabled option. Those above the first and below the last enabled option come into view
// with it.
const reveal = (id: string) => {
	const row = document.getElementById(id);
	const list = row?.closest(".baui-suggest-popup");
	if (!row || !list) {
		return;
	}
	const rows = Array.from(list.querySelectorAll('option:enabled, [role="option"]:not([aria-disabled="true"])'));
	if (row === rows[0]) {
		list.scrollTop = 0;
	}
	if (row === rows.at(-1)) {
		list.scrollTop = list.scrollHeight;
	}
	row.scrollIntoView({ block: "nearest" });
};

/** The surface below a text field that shows its options. The box around both needs the anchor name --baui-options. */
const OptionPopup = <T extends { value: string }>({
	active,
	children,
	entries,
	list,
	message,
	open,
	query,
	row,
}: OptionPopupProps<T>) => {
	const listRef = useRef<HTMLDivElement>(null);
	const attach = useCallback((element: HTMLDivElement) => {
		listRef.current = element;
		return lift(element);
	}, []);
	useEffect(() => {
		if (listRef.current) {
			listRef.current.scrollTop = 0;
		}
	}, [query]);
	// The id counts places, so the best match keeps it while people type. New options for the same text or a loading
	// state leave the list where it is.
	useEffect(() => {
		if (active !== undefined) {
			reveal(active);
		}
	}, [active, query]);
	return (
		<div {...list} ref={open ? attach : undefined} className="baui-suggest-popup" hidden={!open} tabIndex={-1}>
			{children(
				entries.map((entry) =>
					isGroup(entry) ? (
						// A group and an option may share a name, but not a key. WebKit shows the label of an optgroup
						// only inside a select, so a legend holds the heading.
						<fieldset key={`group-${entry.label}`} className="baui-option-group">
							<legend>{entry.label}</legend>
							{entry.options.map(row)}
						</fieldset>
					) : (
						<Fragment key={`option-${entry.value}`}>{row(entry)}</Fragment>
					),
				),
			)}
			{message !== undefined && <p aria-hidden="true">{message}</p>}
		</div>
	);
};

export default OptionPopup;
