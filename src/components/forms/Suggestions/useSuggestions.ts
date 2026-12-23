import {
	type ChangeEvent,
	type InputHTMLAttributes,
	type KeyboardEvent,
	type MouseEvent,
	type Ref,
	useCallback,
	useState,
	useSyncExternalStore,
} from "react";

import { chain } from "@/shared/events";
import { finder, flat, narrow } from "@/shared/options";
import { shareRef } from "@/shared/refs";
import { wrap } from "@/shared/rove";

import type { Suggested, Suggestion } from "./suggestion";

const subscribe = () => () => undefined;

// React tracks input values. Use the native setter so onChange still reports the chosen text.
const enter = (input: HTMLInputElement, value: string) => {
	Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
	input.dispatchEvent(new Event("input", { bubbles: true }));
};

// Leave keys to the caller, to editing shortcuts and to input methods that are still composing text.
const ignored = (event: KeyboardEvent<HTMLInputElement>) =>
	event.currentTarget.readOnly ||
	event.defaultPrevented ||
	event.nativeEvent.isComposing ||
	event.ctrlKey ||
	event.metaKey ||
	event.shiftKey;

interface Keys {
	choose: (option: Suggestion) => void;
	close: (() => void) | undefined;
	picked: Suggestion | undefined;
	show: (value: string, option: Suggestion | undefined) => void;
	step: (input: HTMLInputElement, offset: 1 | -1) => void;
}

// Arrows move through the options, Alt+Down opens the list without choosing, Enter chooses and Escape closes.
const keyMap = ({
	choose,
	close,
	picked,
	show,
	step,
}: Keys): Partial<Record<string, (input: HTMLInputElement) => void>> => ({
	"Alt+ArrowDown": (input) => {
		show(input.value, undefined);
	},
	"Alt+ArrowUp": close,
	ArrowDown: (input) => {
		step(input, 1);
	},
	ArrowUp: (input) => {
		step(input, -1);
	},
	Enter:
		picked &&
		(() => {
			choose(picked);
		}),
	Escape: close,
});

/** Hand the input to the caller's ref, learn the field's label and language, and enter chosen values like typing. */
const useField = (ref: Ref<HTMLInputElement> | undefined) => {
	// The server and the first render keep the native datalist. Scripts then take over.
	const enhanced = useSyncExternalStore<boolean>(
		subscribe,
		() => true,
		() => false,
	);
	const [enterValue, setEnterValue] = useState<(value: string) => void>();
	const [field, setField] = useState<{ lang?: string | undefined; name?: string | undefined }>({});
	const attach = useCallback(
		(node: HTMLInputElement) => {
			const lang = node.closest("[lang]")?.getAttribute("lang") ?? undefined;
			setField({ lang, name: node.labels?.[0]?.textContent ?? undefined });
			setEnterValue(() => (value: string) => {
				enter(node, value);
			});
			return shareRef(ref, node);
		},
		[ref],
	);
	return { attach, enhanced, enterValue, ...field };
};

// Arrows skip the options people cannot choose.
const choices = (options: Suggested) => flat(options).filter(({ disabled }) => disabled !== true);

interface Options {
	filter: boolean | undefined;
	handlers: Pick<InputHTMLAttributes<HTMLInputElement>, "onBlur" | "onChange" | "onClick" | "onKeyDown">;
	onOptionSelect: ((value: string) => void) | undefined;
	options: Suggested;
	ref: Ref<HTMLInputElement> | undefined;
}

/** Track the typed text, the open list and the active option of one combobox. */
export const useSuggestions = ({ filter = true, handlers, onOptionSelect, options: all, ref }: Options) => {
	const { attach, enhanced, enterValue, lang, name } = useField(ref);
	const shown = (query: string) => {
		const found = finder(query, lang);
		return narrow(all, ({ description, label, value }) => !filter || found(label, value, description));
	};
	const [query, setQuery] = useState("");
	const [open, setOpen] = useState(false);
	// Remember the active option by value, so it survives options that arrive while the list is open.
	const [chosen, setChosen] = useState<string>();
	const options = shown(query);
	const rows = flat(options);
	const active = open ? choices(options).find(({ value }) => value === chosen) : undefined;
	const show = (value: string, option: Suggestion | undefined) => {
		setQuery(value);
		setOpen(true);
		setChosen(option?.value);
	};
	// Every way of opening sets the active option again.
	const close = () => {
		setOpen(false);
	};
	const choose = (option: Suggestion) => {
		enterValue?.(option.value);
		close();
		onOptionSelect?.(option.value);
	};
	const step = (input: HTMLInputElement, offset: 1 | -1) => {
		const list = choices(shown(input.value));
		const at = open ? list.findIndex(({ value }) => value === chosen) : -1;
		show(input.value, list[wrap(at, offset, list.length)]);
	};
	const keys = keyMap({ choose, close: open ? close : undefined, picked: active, show, step });
	const events = {
		onBlur: chain(close, handlers.onBlur),
		onChange: chain((event: ChangeEvent<HTMLInputElement>) => {
			show(event.currentTarget.value, undefined);
		}, handlers.onChange),
		// A press on the field or its chevron opens the list, like the browser's list button before scripts load.
		// As with keys, the caller goes first and keeps the list closed with preventDefault.
		onClick: (event: MouseEvent<HTMLInputElement>) => {
			handlers.onClick?.(event);
			if (!open && !event.defaultPrevented && !event.currentTarget.readOnly) {
				show(event.currentTarget.value, undefined);
			}
		},
		onKeyDown: (event: KeyboardEvent<HTMLInputElement>) => {
			handlers.onKeyDown?.(event);
			const key = event.altKey ? `Alt+${event.key}` : event.key;
			const handle = ignored(event) ? undefined : keys[key];
			if (handle) {
				event.preventDefault();
				handle(event.currentTarget);
			}
		},
	};
	const visible = open && rows.length > 0;
	return { active, attach, choose, enhanced, events, lang, name, open, options, query, rows, visible };
};
