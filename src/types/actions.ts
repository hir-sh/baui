import type { ComponentPropsWithRef, ReactNode } from "react";

export interface Action {
	/** Visual weight: primary for the main task, secondary for others, quiet for minor ones, danger for destructive ones. */
	variant?: "primary" | "secondary" | "quiet" | "danger";
}

export interface Tipped {
	/** A few words that show on hover, on keyboard focus and while a finger rests on a button, such as the name of an icon or why a control has to wait. Not everyone finds it, and phones keep a long press on a link for their own menu, so say on the page what everyone needs to know. They also describe the control, unless they only repeat its aria-label. */
	tip?: ReactNode;
}

export interface NewTab {
	/** Open the destination in a new tab. Announced after the text, e.g. "(opens in a new tab)". Adds an arrow. An explicit target wins. */
	newTabLabel?: string;
}

export interface Shortcut {
	/** Keys that do the same, such as "⌘P", at the end of the item. Your app listens for them. They leave where no key can be pressed, as on phones. Screen readers skip them, so name them in aria-keyshortcuts too. */
	shortcut?: ReactNode;
}

export type ButtonProps = ComponentPropsWithRef<"button"> &
	Action &
	Tipped & {
		/** Native invoker command. Pair with commandfor, using the target's id. */
		command?:
			| "show-modal"
			| "close"
			| "request-close"
			| "toggle-popover"
			| "show-popover"
			| "hide-popover"
			| `--${string}`;
		/** React 19 passes the lowercase HTML attribute through without a click handler. */
		commandfor?: string;
		/** Show progress in place of the content at the same size. The button keeps focus and, once scripts run, ignores activation. */
		loading?: boolean;
		/** Announce the busy state, e.g. "Saving". Adds a hidden status region right after the button, so an IconButton that opens a popover loses its open fill: leave it out there. */
		loadingLabel?: string;
		/** Content before the text, usually an Icon, which assistive technology skips. It sits on the right in right-to-left layouts. */
		startIcon?: ReactNode;
		/** Content after the text, usually an Icon, which assistive technology skips. */
		endIcon?: ReactNode;
		/** Fill the width of the container, e.g. for stacked actions on phones. */
		fullWidth?: boolean;
	};
