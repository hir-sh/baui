export interface Suggestion {
	/** Text entered and submitted when the option is chosen. Give each option its own value. */
	value: string;
	/** Visible text, when it differs from the value. */
	label?: string;
}

// An empty or malformed language tag falls back to the browser's language instead of throwing.
const supported = (tag: string | undefined) => {
	try {
		return Intl.getCanonicalLocales(tag)[0];
	} catch {
		return undefined;
	}
};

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
