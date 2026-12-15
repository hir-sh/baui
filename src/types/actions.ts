import type { ComponentPropsWithRef, ReactNode } from "react";

export interface Action {
	/** Visual weight: primary for the main task, secondary for others, quiet for minor ones, danger for destructive ones. */
	variant?: "primary" | "secondary" | "quiet" | "danger";
}

export type ButtonProps = ComponentPropsWithRef<"button"> &
	Action & {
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
