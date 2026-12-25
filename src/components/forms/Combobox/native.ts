import { useEffect, useState } from "react";

import { flat, isGroup, narrow } from "@/shared/options";

import type { ComboboxOption, Entries } from "./entry";

interface Shown {
	multiple: boolean;
	options: Entries;
	picked: readonly ComboboxOption[];
	placeholder: string | undefined;
}

/** The entries for a native select, which shows one line each. It keeps picks that people can no longer choose. */
export const nativeOptions = ({ multiple, options, picked, placeholder = "" }: Shown) => {
	const listed = new Set(flat(options).map(({ value }) => value));
	const line = ({ description, disabled = false, label, value }: ComboboxOption) => ({
		value,
		label: description === undefined ? label : `${label}, ${description}`,
		// Browsers submit no disabled option.
		disabled: disabled && !picked.some((entry) => entry.value === value),
	});
	return [
		...(multiple || listed.has("") ? [] : [{ value: "", label: placeholder }]),
		...narrow(options, () => true).map((entry) =>
			isGroup(entry) ? { label: entry.label, options: entry.options.map(line) } : line(entry),
		),
		...picked.filter(({ value }) => value !== "" && !listed.has(value)).map(line),
	];
};

/** Take over what people did in the native select before scripts loaded: their choice and their focus. */
export const useNative = (
	input: HTMLInputElement | undefined,
	values: readonly string[],
	setValues: (values: readonly string[]) => void,
) => {
	const [focused, setFocused] = useState(false);
	useEffect(() => {
		if (focused) {
			input?.focus();
		}
	}, [focused, input]);
	return (select: HTMLSelectElement) => {
		const chosen = Array.from(select.selectedOptions, ({ value }) => value);
		if (chosen.length !== values.length || chosen.some((value) => !values.includes(value))) {
			setValues(chosen);
		}
		setFocused(select.matches(":focus"));
		return () => undefined;
	};
};
