import {
	type ChangeEvent,
	type InputHTMLAttributes,
	type KeyboardEvent,
	type MouseEvent,
	type Ref,
	useState,
} from "react";

import { useInput } from "@/hooks/useInput";
import { listKeys, press, stepFrom, useOpenList } from "@/hooks/useOpenList";
import { chain } from "@/shared/events";
import { enabled, finder, flat, narrow } from "@/shared/options";

import type { Suggested, Suggestion } from "./suggestion";

// React tracks input values. Use the native setter so onChange still reports the chosen text.
const enter = (input: HTMLInputElement | undefined, value: string) => {
	Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
	input?.dispatchEvent(new Event("input", { bubbles: true }));
};

interface Options {
	filter: boolean | undefined;
	handlers: Pick<InputHTMLAttributes<HTMLInputElement>, "onBlur" | "onChange" | "onClick" | "onKeyDown">;
	onOptionSelect: ((value: string) => void) | undefined;
	options: Suggested;
	ref: Ref<HTMLInputElement> | undefined;
}

/** Track the typed text, the open list and the active option of one combobox. */
export const useSuggestions = ({ filter = true, handlers, onOptionSelect, options: all, ref }: Options) => {
	const { attach, enhanced, input, lang, name } = useInput(ref);
	const { activeIn, close, open, show } = useOpenList<Suggestion>();
	const [query, setQuery] = useState("");
	const shown = (text: string) => {
		const found = finder(text, lang);
		return narrow(all, ({ description, label, value }) => !filter || found(label, value, description));
	};
	const options = shown(query);
	const active = activeIn(enabled(options));
	const openWith = (text: string, option?: Suggestion) => {
		setQuery(text);
		show(option);
	};
	const choose = (option: Suggestion) => {
		enter(input, option.value);
		close();
		onOptionSelect?.(option.value);
	};
	const keys = listKeys({
		close: open ? close : undefined,
		enter:
			active &&
			(() => {
				choose(active);
			}),
		escape: open ? close : undefined,
		open: ({ value }) => {
			openWith(value);
		},
		step:
			(offset) =>
			({ value }) => {
				openWith(value, stepFrom(active, enabled(shown(value)), offset));
			},
	});
	const events = {
		onBlur: chain(close, handlers.onBlur),
		onChange: chain((event: ChangeEvent<HTMLInputElement>) => {
			openWith(event.currentTarget.value);
		}, handlers.onChange),
		// A press on the field or its chevron opens the list, like the browser's list button before scripts load.
		// As with keys, the caller goes first and keeps the list closed with preventDefault.
		onClick: (event: MouseEvent<HTMLInputElement>) => {
			handlers.onClick?.(event);
			if (!open && !event.defaultPrevented && !event.currentTarget.readOnly) {
				openWith(event.currentTarget.value);
			}
		},
		onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
			handlers.onKeyDown?.(event);
			press(event, keys);
		},
	};
	const count = flat(options).length;
	const visible = open && count > 0;
	return { active, attach, choose, count, enhanced, events, name, open, options, query, visible };
};
