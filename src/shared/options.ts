import { supported } from "./language";

interface Option {
	value: string;
	disabled?: boolean;
}

/** Options of a Select, a Combobox or Suggestions under one heading. */
export interface OptionGroup<T> {
	/** Visible heading. Give each group its own. */
	label: string;
	options: readonly T[];
	/** Show the options but keep people from choosing them. */
	disabled?: boolean;
}

export const isGroup = <T extends Option>(entry: T | OptionGroup<T>): entry is OptionGroup<T> => "options" in entry;

/** Keep some options under their headings. A heading without options goes too, and a disabled group disables its own. */
export const narrow = <T extends Option>(
	entries: readonly (T | OptionGroup<T>)[],
	keep: (option: T) => boolean,
): readonly (T | OptionGroup<T>)[] =>
	entries.flatMap<T | OptionGroup<T>>((entry) => {
		if (!isGroup(entry)) {
			return keep(entry) ? [entry] : [];
		}
		const kept = entry.options.filter(keep);
		const options = entry.disabled === true ? kept.map((option) => ({ ...option, disabled: true })) : kept;
		return options.length > 0 ? [{ ...entry, options }] : [];
	});

/** The options of every group and those outside one, in reading order. */
export const flat = <T extends Option>(entries: readonly (T | OptionGroup<T>)[]) =>
	entries.flatMap((entry) => (isGroup(entry) ? entry.options : [entry]));

/** The options people can choose, which arrows step through. */
export const enabled = <T extends Option>(entries: readonly (T | OptionGroup<T>)[]) =>
	flat(entries).filter(({ disabled }) => disabled !== true);

/** Ignore case and accents, so "zurich" finds "Zürich". Without a locale, the language of the device changes nothing. */
export const fold = (text: string, locale = "en") =>
	text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLocaleLowerCase(locale);

/** Whether one of an option's lines contains the typed text, compared in the given language. */
export const finder = (query: string, lang: string | undefined) => {
	const locale = supported(lang);
	const needle = fold(query.trim(), locale);
	return (...lines: (string | undefined)[]) => fold(lines.join("\n"), locale).includes(needle);
};

/** The one option with this text as its label. Two options with the same label leave the choice to people. */
export const titled = <T extends Option & { label: string }>(
	options: readonly T[],
	text: string,
	lang: string | undefined,
) => {
	const locale = supported(lang);
	const name = fold(text.trim(), locale);
	const named = options.filter(({ label }) => fold(label, locale) === name);
	return named.length === 1 ? named[0] : undefined;
};
