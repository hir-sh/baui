import ts from "typescript";

const words = (parts: ts.SymbolDisplayPart[] | undefined) =>
	ts.displayPartsToString(parts).replaceAll(/\s+/gu, " ").trim();

const alternative = (text: string) => {
	const [name = "", ...when] = text.split(" ");
	return { name, when: when.join(" ") };
};

// When to use an export, from the tags of its comment: @use once, "@instead Name when", @tip and @avoid as often
// as needed.
export const usage = (symbol: ts.Symbol) => {
	const tags = symbol.getJsDocTags().map(({ name, text }) => ({ name, text: words(text) }));
	const all = (name: string) => tags.filter((tag) => tag.name === name).map(({ text }) => text);
	const [use] = all("use");
	const [instead, tips, avoid] = [all("instead").map(alternative), all("tip"), all("avoid")];
	if (use === undefined) {
		if (instead.length + tips.length + avoid.length > 0) {
			throw new Error(
				`Add an @use tag to the comment of ${symbol.name}. Its @instead, @tip and @avoid need one.`,
			);
		}
		return undefined;
	}
	return { use, instead, tips, avoid };
};
