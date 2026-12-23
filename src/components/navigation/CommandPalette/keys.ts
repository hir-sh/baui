import type { KeyboardEvent, PointerEvent } from "react";

import { rove } from "@/shared/rove";

const arrows: Partial<Record<string, number>> = { ArrowDown: 1, ArrowUp: -1 };

const go = (event: KeyboardEvent, target: HTMLElement | undefined) => {
	if (target) {
		event.preventDefault();
		target.focus();
	}
};

// Enter opens the marked result: the one under the pointer, else the first. The arrow keys go on from the pointer.
// Home and End keep moving the caret.
const fromField = (event: KeyboardEvent, stops: readonly HTMLElement[]) => {
	const pointed = stops.findIndex((stop) => stop.matches("[data-pointed]"));
	const marked = stops[Math.max(pointed, 1)];
	if (event.key === "Enter" && marked) {
		event.preventDefault();
		marked.click();
		return;
	}
	const next = arrows[event.key] === undefined ? undefined : rove(event, arrows, stops.length, Math.max(pointed, 0));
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

const fieldSelector = ".baui-command-search > .baui-input";

/**
 * Whether a move of the pointer marks the result under it. A finger that scrolls marks nothing. Focus on another result
 * returns to the field, so only one result stands out.
 */
export const points = ({ currentTarget, pointerType }: PointerEvent<HTMLElement>) => {
	if (pointerType === "touch") {
		return false;
	}
	const { activeElement } = document;
	if (activeElement !== currentTarget && activeElement?.matches(".baui-command") === true) {
		currentTarget.closest("dialog")?.querySelector<HTMLElement>(fieldSelector)?.focus();
	}
	return true;
};

/**
 * Arrow keys move focus through the search field and the results, wrapping at both ends. Home and
 * End reach the field and the last result.
 */
export const travel = (event: KeyboardEvent<HTMLElement>) => {
	if (event.nativeEvent.isComposing) {
		return;
	}
	const stops = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(`${fieldSelector}, .baui-command`));
	const from = stops.findIndex((stop) => stop === document.activeElement);
	if (from === 0) {
		fromField(event, stops);
	} else {
		fromResult(event, stops, from);
	}
};
