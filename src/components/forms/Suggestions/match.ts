import { supported } from "@/shared/language";

export interface Suggestion {
	/** Text entered and submitted when the option is chosen. Give each option its own value. */
	value: string;
	/** Visible text, when it differs from the value. */
	label?: string;
}

// Ignore case and accents, so "zurich" finds "Zürich".
const fold = (text: string, locale: string | undefined) =>
	text
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "")
		.toLocaleLowerCase(locale);

/** Keep options whose label or value contains the typed text, compared in the given language. */
export const matching = (options: readonly Suggestion[], query: string, lang: string | undefined) => {
	const locale = supported(lang);
	const needle = fold(query.trim(), locale);
	return options.filter(({ label, value }) => fold([label, value].join("\n"), locale).includes(needle));
};
