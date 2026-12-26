import { useEffect, useState } from "react";

import { useControlled } from "@/hooks/useControlled";
import { useFormReset } from "@/hooks/useFormReset";

import type { ComboboxOption } from "./entry";
import { useNative } from "./native";

const same = <T>(first: readonly T[], second: readonly T[]) =>
	first.length === second.length && first.every((item, index) => item === second[index]);

export interface Picks {
	defaults: string | readonly string[] | undefined;
	multiple: boolean;
	onChange: (values: readonly string[]) => void;
	values: string | readonly string[] | undefined;
}

// A field for one pick always holds one value, which is empty before someone picks.
const listOf = (value: string | readonly string[]) => (typeof value === "string" ? [value] : value);

/** The picked values and their entries, in the order people picked them. */
export const usePicks = (
	{ defaults, multiple, onChange, values: controlled }: Picks,
	rows: readonly ComboboxOption[],
	input: HTMLInputElement | undefined,
) => {
	// A controlled field without defaults returns to its first value.
	const [first] = useState(controlled);
	const initial = listOf(defaults ?? first ?? (multiple ? [] : ""));
	const given = controlled === undefined ? undefined : listOf(controlled);
	const [values, setValues] = useControlled(given, () => initial, onChange);
	// The form hears of a pick like of any native choice, once its select holds the new values.
	const [carrier, setCarrier] = useState<HTMLSelectElement | null>(null);
	const [changes, setChanges] = useState(0);
	useEffect(() => {
		if (changes > 0) {
			carrier?.dispatchEvent(new Event("change", { bubbles: true }));
		}
	}, [carrier, changes]);
	// Search results from a server may no longer list a picked entry, so remember it.
	const [seen, setSeen] = useState<readonly ComboboxOption[]>([]);
	const find = (value: string) => [...rows, ...seen].find((entry) => entry.value === value);
	const known = values.flatMap((value) => find(value) ?? []);
	if (!same(known, seen)) {
		setSeen(known);
	}
	// A form reset brings back the first picks.
	useFormReset(input, () => {
		if (!same(initial, values)) {
			setValues(initial);
		}
	});
	const adopt = useNative(input, values, setValues);
	const change = (next: readonly string[]) => {
		setValues(next);
		setChanges((count) => count + 1);
	};
	return {
		adopt,
		add: (value: string) => {
			if (!values.includes(value)) {
				change(multiple ? [...values, value] : [value]);
			}
		},
		changes,
		has: ({ value }: ComboboxOption) => values.includes(value),
		// An entry nobody has seen shows its value.
		picked: values.map((value) => find(value) ?? { value, label: value }),
		remove: (value: string) => {
			change(values.filter((other) => other !== value));
		},
		setCarrier,
		values,
	};
};
