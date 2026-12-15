import type { KeyboardEvent } from "react";

import { rove } from "@/shared/rove";

const arrows: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

const go = (event: KeyboardEvent, target: HTMLElement | undefined) => {
	if (target) {
		event.preventDefault();
		target.focus();
	}
};

// Enter opens the first result. Home and End keep moving the caret.
const fromField = (event: KeyboardEvent, stops: readonly HTMLElement[]) => {
	const first = stops[1];
	if (event.key === "Enter" && first) {
		event.preventDefault();
		first.click();
		return;
	}
	const next = arrows[event.key] === undefined ? undefined : rove(event, arrows, stops.length, 0);
	go(event, next === undefined ? undefined : stops[next]);
};

// A letter typed on a result goes on in the search field.
const fromResult = (event: KeyboardEvent, stops: readonly HTMLElement[], from: number) => {
	const next = rove(event, arrows, stops.length, from);
	if (next === undefined && /^\S$/u.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
		stops[0]?.focus();
	}
	go(event, next === undefined ? undefined : stops[next]);
};

/**
 * Arrow keys move focus through the search field and the results, wrapping at both ends. Home and
 * End reach the field and the last result.
 */
export const travel = (event: KeyboardEvent<HTMLElement>) => {
	if (event.nativeEvent.isComposing) {
		return;
	}
	const stops = Array.from(
		event.currentTarget.querySelectorAll<HTMLElement>(".baui-command-search > .baui-input, .baui-command"),
	);
	const from = stops.findIndex((stop) => stop === document.activeElement);
	if (from === 0) {
		fromField(event, stops);
	} else {
		fromResult(event, stops, from);
	}
};
