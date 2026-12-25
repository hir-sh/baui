import ts from "typescript";

const words = (parts: ts.SymbolDisplayPart[] | undefined) =>
	ts.displayPartsToString(parts).replaceAll(/\s+/gu, " ").trim();

const alternative = (text: string) => {
	const [name = "", ...when] = text.split(" ");
	return { name, when: when.join(" ") };
};

// When to use an export, from the tags of its comment: @use once, "@instead Name when" and @tip as often as needed.
export const usage = (symbol: ts.Symbol) => {
	const tags = symbol.getJsDocTags().map(({ name, text }) => ({ name, text: words(text) }));
	const all = (name: string) => tags.filter((tag) => tag.name === name).map(({ text }) => text);
	const [use] = all("use");
	return use === undefined ? undefined : { use, instead: all("instead").map(alternative), tips: all("tip") };
};
