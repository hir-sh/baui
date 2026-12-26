import { type ComponentPropsWithRef, type KeyboardEvent, type ReactElement, type Ref, useCallback } from "react";

import { classes } from "@/shared/classes";
import { rove, rowSteps } from "@/shared/rove";

type ToolbarProps = ComponentPropsWithRef<"div"> & {
	/** Names the group of controls, such as "Text formatting". */
	"aria-label": string;
	/** Vertical stacks the controls for a side rail, and the up and down arrows move between them. */
	orientation?: "horizontal" | "vertical";
};

const vertical = { ArrowUp: -1, ArrowDown: 1 };
const controls = "button, a[href], input:not([type=hidden]), select, textarea, [tabindex]";
// An element the app made focusable only from scripts, such as a status region, stays out.
const scripted = '[tabindex^="-"]:not(button, a[href], input, select, textarea)';
// Controls the toolbar has taken in, which keep their place after it sets their tabindex to -1.
const roving = new WeakSet<Element>();
// Popups, dialogs and hidden parts inside the toolbar keep their own focus order.
const apart = "[hidden], [inert], [popover], dialog";
// Fields that need the arrow keys themselves, for the caret or their own choices.
const typing =
	"textarea, select, [contenteditable]:not([contenteditable=false]), input:not([type=button], [type=checkbox], [type=image], [type=reset], [type=submit])";

const items = (toolbar: HTMLElement) =>
	Array.from(toolbar.querySelectorAll<HTMLElement>(controls)).filter(
		(item) =>
			!item.matches(":disabled") &&
			!toolbar.contains(item.closest(apart)) &&
			(roving.has(item) || !item.matches(scripted)),
	);

// Leaves one tab stop: the chosen control, else the current stop, else the first control.
const restop = (toolbar: HTMLElement, chosen?: EventTarget) => {
	const all = items(toolbar);
	const stop =
		all.find((item) => item === chosen) ?? all.find((item) => item.getAttribute("tabindex") === "0") ?? all[0];
	for (const item of all) {
		roving.add(item);
		item.tabIndex = item === stop ? 0 : -1;
	}
};

const keys = (toolbar: HTMLElement) => {
	if (toolbar.getAttribute("aria-orientation") === "vertical") {
		return vertical;
	}
	return rowSteps(toolbar);
};

const move = (event: KeyboardEvent<HTMLDivElement>) => {
	const toolbar = event.currentTarget;
	const all = items(toolbar);
	const from = all.find((item) => item === event.target);
	if (from === undefined || from.matches(typing)) {
		return;
	}
	const next = rove(event, keys(toolbar), all.length, all.indexOf(from));
	if (next !== undefined) {
		event.preventDefault();
		all[next]?.focus();
	}
};

// Passes the toolbar to the app's ref and returns how to take it back.
const share = (ref: Ref<HTMLDivElement> | undefined, toolbar: HTMLDivElement) => {
	if (typeof ref === "function") {
		const cleanup = ref(toolbar);
		return cleanup ?? (() => ref(null));
	}
	if (ref) {
		ref.current = toolbar;
		return () => {
			ref.current = null;
		};
	}
	return () => undefined;
};

// Scripts turn the controls into one tab stop and keep it as controls appear, leave or turn
// disabled. Without scripts every control keeps its own.
const useStops = (ref: Ref<HTMLDivElement> | undefined) =>
	useCallback(
		(toolbar: HTMLDivElement) => {
			restop(toolbar);
			const observer = new MutationObserver(() => {
				restop(toolbar);
			});
			observer.observe(toolbar, {
				attributeFilter: ["disabled", "hidden", "inert"],
				childList: true,
				subtree: true,
			});
			const release = share(ref, toolbar);
			return () => {
				observer.disconnect();
				release();
			};
		},
		[ref],
	);

/**
 * Groups related controls, such as formatting or bulk actions, into one tab stop. Arrow keys move between the
 * controls and Home and End reach the ends. Text fields inside keep their arrow keys.
 *
 * @use Tools that work on one thing, such as formatting a text or acting on selected rows.
 * @instead ActionBar for the main action of a page.
 * @instead Cluster for two or three separate buttons.
 * @avoid Symbols without a name. Give each one a `tip`.
 */
const Toolbar = ({
	className,
	onFocus,
	onKeyDown,
	orientation = "horizontal",
	ref,
	...props
}: ToolbarProps): ReactElement => (
	<div
		{...props}
		ref={useStops(ref)}
		aria-orientation={orientation}
		className={classes("baui-toolbar", className)}
		role="toolbar"
		tabIndex={-1}
		onFocus={(event) => {
			restop(event.currentTarget, event.target);
			onFocus?.(event);
		}}
		onKeyDown={(event) => {
			onKeyDown?.(event);
			if (!event.defaultPrevented) {
				move(event);
			}
		}}
	/>
);

export default Toolbar;
