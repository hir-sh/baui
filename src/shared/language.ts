/** A language tag as Intl accepts it. An empty or malformed one falls back to the browser's language instead of throwing. */
export const supported = (tag: string | undefined) => {
	try {
		return Intl.getCanonicalLocales(tag)[0];
	} catch {
		return undefined;
	}
};
