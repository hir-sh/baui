import { posix } from "node:path";

import ts from "typescript";

import { storyPaths } from "../storybookCoverage.ts";

// The Shell › Forma story renders this file. Every module it imports, directly or through other
// modules, is part of the showcase.
export const showcaseEntry = "stories/forma/Store.tsx";
export const barrelPath = "src/index.ts";

type Read = (path: string) => string | undefined;

const extensions = ["", ".tsx", ".ts", "/index.tsx", "/index.ts"];

// Only relative imports stay inside the repository. Packages and styles are not showcase code.
const resolve = (from: string, specifier: string, read: Read) => {
	if (!specifier.startsWith(".")) {
		return undefined;
	}
	const base = posix.join(posix.dirname(from), specifier);
	return extensions
		.map((extension) => base + extension)
		.find((path) => /\.tsx?$/u.test(path) && read(path) !== undefined);
};

interface Bindings {
	namespaces: Set<string>;
	names: Map<string, string>;
}

const bindBarrel = (clause: ts.ImportClause | undefined, bindings: Bindings) => {
	const named = clause?.namedBindings;
	if (named && ts.isNamespaceImport(named)) {
		bindings.namespaces.add(named.name.text);
	} else if (named) {
		for (const element of named.elements) {
			bindings.names.set(element.name.text, (element.propertyName ?? element.name).text);
		}
	}
};

// `<Ui.Button>` through a namespace import, or `<Button>` and `<Action>` through named imports.
const tagName = (tag: ts.JsxTagNameExpression, bindings: Bindings) => {
	if (ts.isIdentifier(tag)) {
		return bindings.names.get(tag.text);
	}
	if (ts.isPropertyAccessExpression(tag) && ts.isIdentifier(tag.expression)) {
		return bindings.namespaces.has(tag.expression.text) ? tag.name.text : undefined;
	}
	return undefined;
};

const scan = (path: string, text: string, read: Read) => {
	const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
	const bindings: Bindings = { namespaces: new Set(), names: new Map() };
	const imports: string[] = [];
	const tags = new Set<string>();
	for (const statement of source.statements) {
		if (ts.isImportDeclaration(statement) && ts.isStringLiteral(statement.moduleSpecifier)) {
			const target = resolve(path, statement.moduleSpecifier.text, read);
			if (target === barrelPath) {
				bindBarrel(statement.importClause, bindings);
			} else if (target !== undefined) {
				imports.push(target);
			}
		}
	}
	const visit = (node: ts.Node) => {
		if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
			const name = tagName(node.tagName, bindings);
			if (name !== undefined) {
				tags.add(name);
			}
		}
		ts.forEachChild(node, visit);
	};
	visit(source);
	return { imports, tags };
};

/** Library exports used as JSX elements in the entry file and every module it imports. */
export const renderedComponents = (read: Read, entry = showcaseEntry) => {
	const rendered = new Set<string>();
	const queue = [entry];
	const seen = new Set(queue);
	for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
		const { imports, tags } = scan(path, read(path) ?? "", read);
		for (const tag of tags) {
			rendered.add(tag);
		}
		for (const target of imports.filter((file) => !seen.has(file))) {
			seen.add(target);
			queue.push(target);
		}
	}
	return rendered;
};

/** Components exported from the barrel that the showcase never renders, in barrel order. */
export const missingComponents = (barrel: string, rendered: ReadonlySet<string>) =>
	[...storyPaths(barrel).keys()].filter((name) => !rendered.has(name));

export const missingMessage = (missing: readonly string[]) =>
	[
		`The Forma showcase does not render ${missing.join(", ")}.`,
		`Use each one where a store's back office would need it, in ${posix.dirname(showcaseEntry)}`,
		"(Storybook: Layout › Shell › Forma), in English and Arabic. Then run pnpm run docs:showcase.",
	].join("\n");
