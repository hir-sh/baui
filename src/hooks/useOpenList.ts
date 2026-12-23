import { type KeyboardEvent, useState } from "react";

import { wrap } from "@/shared/rove";

type Act = (input: HTMLInputElement) => void;

// Leave keys to the caller, to editing shortcuts and to input methods that are still composing text.
const ignored = (event: KeyboardEvent<HTMLInputElement>) =>
	event.currentTarget.readOnly ||
	event.defaultPrevented ||
	event.nativeEvent.isComposing ||
	event.ctrlKey ||
	event.metaKey ||
	event.shiftKey;

/** Run the action for a pressed key and keep the browser from handling it too. Names Alt+ArrowDown like that. */
export const press = (event: KeyboardEvent<HTMLInputElement>, keys: Partial<Record<string, Act | undefined>>) => {
	const key = event.altKey ? `Alt+${event.key}` : event.key;
	const act = ignored(event) ? undefined : keys[key];
	if (act) {
		event.preventDefault();
		act(event.currentTarget);
	}
};

interface Actions {
	close: (() => void) | undefined;
	enter: (() => void) | undefined;
	escape: (() => void) | undefined;
	open: Act;
	step: (offset: 1 | -1) => Act;
}

/** Arrows move through the options and Alt+Down only opens the list. An undefined action leaves its key to the browser. */
export const listKeys = ({ close, enter, escape, open, step }: Actions) => ({
	"Alt+ArrowDown": open,
	"Alt+ArrowUp": close,
	ArrowDown: step(1),
	ArrowUp: step(-1),
	Enter: enter,
	Escape: escape,
});

/** The open list below a text field and its active option, which arrows move while focus stays in the field. */
export const useOpenList = <T extends { value: string }>() => {
	const [open, setOpen] = useState(false);
	// Remember the active option by value, so it survives options that arrive while the list is open.
	const [chosen, setChosen] = useState<string>();
	return {
		open,
		// Every way of opening sets the active option again.
		close: () => {
			setOpen(false);
		},
		show: (active: T | undefined) => {
			setOpen(true);
			setChosen(active?.value);
		},
		activeIn: (options: readonly T[]) => (open ? options.find(({ value }) => value === chosen) : undefined),
	};
};

/** The option one step away, wrapping at both ends. Without an active one the first or last option comes next. */
export const stepFrom = <T extends { value: string }>(active: T | undefined, options: readonly T[], offset: 1 | -1) =>
	options[
		wrap(
			options.findIndex(({ value }) => value === active?.value),
			offset,
			options.length,
		)
	];
