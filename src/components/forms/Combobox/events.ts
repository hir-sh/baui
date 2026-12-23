import type { ChangeEvent, InputHTMLAttributes, KeyboardEvent, MouseEvent } from "react";

import { listKeys, press } from "@/hooks/useOpenList";
import { chain } from "@/shared/events";

import type { Combo } from "./useCombobox";

type Handlers = Pick<InputHTMLAttributes<HTMLInputElement>, "onBlur" | "onClick" | "onKeyDown">;

const keysOf = ({ active, close, finish, open, pick, settle, start, step, text }: Combo) => {
	const busy = open || text !== undefined;
	const enter = () => {
		if (active) {
			pick(active);
		} else {
			settle();
		}
	};
	return listKeys({
		close: open ? close : undefined,
		enter: busy ? enter : undefined,
		escape: busy ? finish : undefined,
		open: start,
		step,
	});
};

// Backspace in the empty field takes back the last pick. Holding it down only clears the text.
const removeLast = ({ multiple, query, remove, values }: Combo, repeat: boolean) => {
	const last = values.at(-1);
	return multiple && query === "" && !repeat && last !== undefined
		? () => {
				remove(last);
			}
		: undefined;
};

// Leaving with Tab picks the match for the typed text.
const leave = ({ active, add, finish, query }: Combo) => {
	if (query !== "" && active) {
		add(active.value);
		finish();
	}
};

/** What the field does with typing, presses and keys. The caller's handlers go first and may take over. */
export const fieldEvents = (combo: Combo, handlers: Handlers) => ({
	onBlur: chain(combo.settle, handlers.onBlur),
	onChange: (event: ChangeEvent<HTMLInputElement>) => {
		combo.type(event.currentTarget.value);
	},
	// A press on the field or its chevron opens the list with every entry. The next key replaces the text.
	onClick: (event: MouseEvent<HTMLInputElement>) => {
		handlers.onClick?.(event);
		if (!combo.open && !event.defaultPrevented && !event.currentTarget.readOnly) {
			event.currentTarget.select();
			combo.start();
		}
	},
	onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
		handlers.onKeyDown?.(event);
		if (event.key === "Tab" && !event.defaultPrevented) {
			leave(combo);
		}
		press(event, { ...keysOf(combo), Backspace: removeLast(combo, event.repeat) });
	},
});
