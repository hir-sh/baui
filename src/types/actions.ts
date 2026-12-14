import type { ComponentPropsWithRef } from "react";

export interface Action {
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
	};
