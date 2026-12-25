import { type Ref, useState } from "react";

import { useInput } from "@/hooks/useInput";
import { stepFrom, useOpenList } from "@/hooks/useOpenList";
import { enabled, finder, flat, narrow, titled } from "@/shared/options";

import type { ComboboxOption, Entries } from "./entry";
import { type Picks, usePicks } from "./usePicks";

interface Search {
	filter: boolean | undefined;
	loading: boolean | undefined;
	onQueryChange: ((query: string) => void) | undefined;
	options: Entries;
}

/** The text someone types and the entries it finds. Text is undefined while the field shows the picked entry. */
const useSearch = ({ filter = true, loading, onQueryChange, options }: Search, lang: string | undefined) => {
	const [text, setText] = useState<string>();
	const query = text ?? "";
	const found = finder(query, lang);
	const entries = narrow(options, ({ description, label }) => !filter || found(label, description));
	const choices = enabled(entries);
	return {
		choices,
		count: flat(entries).length,
		entries,
		// Enter picks the first match without an arrow key. While results load, the old ones do not count.
		first: loading === true || query.trim() === "" ? undefined : choices[0],
		query,
		search: (next: string | undefined) => {
			setText(next);
			if ((next ?? "") !== query) {
				onQueryChange?.(next ?? "");
			}
		},
		text,
	};
};

/** A pick is news until someone types or opens the list. */
const useNews = (changes: number) => {
	const [heard, setHeard] = useState(0);
	return {
		fresh: changes !== heard,
		hear: () => {
			setHeard(changes);
		},
	};
};

/** Track the picks, the typed text, the open list and the active entry of one combobox. */
export const useCombobox = (props: Picks & Search & { ref: Ref<HTMLInputElement> | undefined }) => {
	const { multiple, options, ref } = props;
	const field = useInput(ref);
	const { activeIn, close, open, show } = useOpenList<ComboboxOption>();
	const picks = usePicks(props, flat(options), field.input);
	const found = useSearch(props, field.lang);
	const { choices, first, query, search, text } = found;
	const { fresh, hear } = useNews(picks.changes);
	const active = activeIn(choices) ?? (open ? first : undefined);
	const finish = () => {
		search(undefined);
		close();
	};
	return {
		...picks,
		...found,
		...field,
		active,
		close,
		finish,
		fresh,
		multiple,
		open,
		// A field for several picks stays open and clears the text for the next one.
		pick: (entry: ComboboxOption) => {
			(multiple && picks.has(entry) ? picks.remove : picks.add)(entry.value);
			if (multiple) {
				search("");
				show(entry);
			} else {
				finish();
			}
		},
		// Text that names one entry picks it. In a field for one pick, cleared text clears the pick. Other text goes.
		settle: () => {
			const cleared = multiple || query.trim() !== "" ? undefined : "";
			const value = titled(choices, query, field.lang)?.value ?? cleared;
			if (text !== undefined && value !== undefined) {
				picks.add(value);
			}
			finish();
		},
		start: () => {
			hear();
			show(choices.find(picks.has));
		},
		// A closed list opens at the picked entry.
		step: (offset: 1 | -1) => () => {
			if (!open) {
				hear();
			}
			show((open ? undefined : choices.find(picks.has)) ?? stepFrom(active, choices, offset));
		},
		type: (next: string) => {
			search(next);
			hear();
			show(undefined);
		},
	};
};

export type Combo = ReturnType<typeof useCombobox>;
