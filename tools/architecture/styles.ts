import { type AnyNode, CssSyntaxError, parse, type Root, type Rule } from "postcss";
import valueParser from "postcss-value-parser";

import { checkImport, isTokens, type Report } from "./imports.ts";

const colorFunction = /^(?:rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color|device-cmyk)$/iu;
const colorLiteral =
	/^(?:#[\da-f]{3,8}|black|white|red|green|blue|gr[ae]y|orange|purple|pink|yellow|teal|navy|rebeccapurple)$/iu;
const themeSize =
	/^(?:(?:row-|column-)?gap|(?:padding|margin)(?:-|$)|border.*radius|font(?:-|$)|letter-spacing|line-height|(?:box|text)-shadow|(?:animation|transition)(?:-|$))/u;
const dimension = /^-?(?:\d+(?:\.\d+)?|\.\d+)(?:r?em|px|pt|ms|s)$/iu;
const neutral = /^(?:inherit|initial|unset|revert(?:-layer)?|none|normal|0)$/iu;

export const stylesheet = (file: string, text: string, report: Report) => {
	try {
		return parse(text, { from: file });
	} catch (error) {
		if (!(error instanceof CssSyntaxError)) {
			throw error;
		}
		report(error.line ?? 1, "css-syntax", `Fix CSS: ${error.reason}`);
		return undefined;
	}
};

export const declarations = (root: Root) => {
	const names = new Set<string>();
	root.walkDecls(/^--/u, (decl) => {
		names.add(decl.prop);
	});
	root.walkAtRules("property", (rule) => {
		names.add(rule.params);
	});
	return names;
};

/** The variables that styles use, in a value or in a condition such as `@container style(--wide)`. */
export const readings = (root: Root) => {
	const names: string[] = [];
	const collect = (text: string) => {
		names.push(...(text.match(/--[\w-]+/gu) ?? []));
	};
	root.walkDecls((decl) => {
		collect(decl.value);
	});
	root.walkAtRules(/^(?!property$)/u, (rule) => {
		collect(rule.params);
	});
	return names;
};

/** Tokens are public, so apps may read them. A variable of a component has no other reader than the library. */
export const checkUnread = (file: string, root: Root, used: ReadonlySet<string>, report: Report) => {
	if (isTokens(file)) {
		return;
	}
	root.walkDecls(/^--/u, (decl) => {
		if (!used.has(decl.prop)) {
			report(decl.source?.start?.line ?? 1, "unused-variable", `Remove ${decl.prop}, because nothing reads it.`);
		}
	});
};

const inScope = (rule: Rule) => {
	for (let node: AnyNode | undefined = rule.parent; node !== undefined; node = node.parent) {
		if (node.type === "rule") {
			return true;
		}
		if (node.type === "atrule" && /^(?:scope|(?:-webkit-)?keyframes)$/u.test(node.name)) {
			return true;
		}
	}
	return false;
};

const leaks = (selector: string, theme: boolean) => {
	if (theme && selector === ":root") {
		return false;
	}
	if (selector.includes(":global")) {
		return true;
	}
	// Ignore state filters: :not(.disabled) does not scope the subject to a class.
	const subject = selector.replace(/:(?:not|has)\([^)]*\)/gu, "");
	// [class*="baui-"] and [class^="baui-"] reach library elements. A consumer class that contains
	// "baui-" opts in, like a .baui-* class.
	return !/[.#][\w-]|\[data-|\[class[*^]=["']?baui-|:host\b/u.test(subject);
};

const cssImport = (params: string) => {
	const first = valueParser(params).nodes[0];
	if (first?.type === "function") {
		return first.nodes[0]?.value;
	}
	return first?.value;
};

const themeWord = (property: string, value: string) => {
	if (neutral.test(value) || value.startsWith("--")) {
		return false;
	}
	if (colorLiteral.test(value) && /color|background|border|shadow|outline|fill|stroke|^--/u.test(property)) {
		return true;
	}
	if (/^(?:font-family|font-weight|line-height)$/u.test(property)) {
		return true;
	}
	return themeSize.test(property) && dimension.test(value) && Number.parseFloat(value) !== 0;
};

const hardcoded = (property: string, node: valueParser.Node) => {
	if (node.type === "function") {
		return colorFunction.test(node.value);
	}
	if (node.type === "string") {
		return /^(?:font|font-family)$/u.test(property);
	}
	return node.type === "word" && themeWord(property, node.value);
};

const missingName = (node: valueParser.FunctionNode, names: ReadonlySet<string>) => {
	if (node.value !== "var") {
		return undefined;
	}
	const name = node.nodes.find((part) => part.type === "word")?.value ?? "a custom property";
	return names.has(name) ? undefined : name;
};

export const checkValue = (
	property: string,
	value: string,
	names: ReadonlySet<string>,
	fail: (rule: string, fix: string) => void,
) => {
	const parts: valueParser.Node[] = [];
	valueParser(value).walk((node) => {
		if (node.type === "function") {
			if (node.value === "url") {
				return false;
			}
			const missing = missingName(node, names);
			if (missing !== undefined) {
				fail("unknown-token", `Define ${missing} or use an existing token.`);
			}
		}
		parts.push(node);
		return undefined;
	});
	for (const node of parts) {
		if (property === "content" && node.type === "string" && /\p{L}/u.test(node.value)) {
			fail("ui-text", "Pass translated content through markup.");
		}
	}
	if (parts.some((node) => hardcoded(property, node))) {
		fail("theme-value", `Replace the literal in ${property} with a theme token.`);
	}
};

export const checkStyles = (file: string, root: Root, tokens: ReadonlySet<string>, report: Report) => {
	const theme = isTokens(file);
	const names = new Set([...tokens, ...declarations(root)]);
	root.walkAtRules("import", (rule) => {
		const path = cssImport(rule.params);
		if (path !== undefined) {
			checkImport(file, path, rule.source?.start?.line ?? 1, report);
		}
	});
	root.walkRules((rule) => {
		if (inScope(rule)) {
			return;
		}
		const global = rule.selectors.find((selector) => leaks(selector, theme));
		if (global !== undefined) {
			report(rule.source?.start?.line ?? 1, "global-style", `Scope ${global} to the component.`);
		}
	});
	root.walkDecls((decl) => {
		const line = decl.source?.start?.line ?? 1;
		checkValue(decl.prop, decl.value, names, (rule, fix) => {
			if (!theme || rule !== "theme-value") {
				report(line, rule, fix);
			}
		});
	});
};
