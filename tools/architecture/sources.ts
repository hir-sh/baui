import ts from "typescript";

import { checkComponents } from "./components.ts";
import { checkImport, isHooks, isPure, isTokens, moduleName, type Report } from "./imports.ts";
import { checkMarkup } from "./markup.ts";
import { checkStyles, checkUnread, declarations, readings, stylesheet } from "./styles.ts";

const globals = new Set([
	"window",
	"document",
	"navigator",
	"localStorage",
	"sessionStorage",
	"location",
	"matchMedia",
	"ResizeObserver",
	"IntersectionObserver",
	"MutationObserver",
	"HTMLElement",
	"requestAnimationFrame",
]);

const unbound = (node: ts.Node, checker: ts.TypeChecker) => {
	if (ts.isShorthandPropertyAssignment(node.parent)) {
		return checker.getShorthandAssignmentValueSymbol(node.parent) === undefined;
	}
	if (ts.isPropertyAccessExpression(node.parent) && node.parent.name === node) {
		return node.parent.expression.getText() === "globalThis";
	}
	return checker.getSymbolAtLocation(node)?.declarations === undefined;
};

// Hooks may use React, so only the pure layers report the React global.
const checkGlobal = (
	node: ts.Node,
	checker: ts.TypeChecker,
	fail: (rule: string, fix: string) => void,
	allowReact: boolean,
) => {
	if (!ts.isIdentifier(node)) {
		return;
	}
	if (globals.has(node.text) && unbound(node, checker)) {
		fail("no-browser", "Move browser access to a component. Pass plain values to helpers.");
	}
	if (!allowReact && node.text === "React" && unbound(node, checker)) {
		fail("no-react", "Move React code to a component.");
	}
};

const layoutRead = (node: ts.Node, checker: ts.TypeChecker) => {
	if (ts.isNewExpression(node)) {
		return (
			/^(?:(?:window|globalThis)\.)?ResizeObserver$/u.test(node.expression.getText()) &&
			unbound(
				ts.isPropertyAccessExpression(node.expression) ? node.expression.expression : node.expression,
				checker,
			)
		);
	}
	if (ts.isPropertyAccessExpression(node)) {
		return (
			/^(?:window|globalThis)\.(?:innerWidth|innerHeight|onresize)$/u.test(node.getText()) &&
			unbound(node.expression, checker)
		);
	}
	return false;
};

const layoutScript = (node: ts.Node, checker: ts.TypeChecker) => {
	if (!ts.isCallExpression(node)) {
		return layoutRead(node, checker);
	}
	const method = node.expression.getText();
	const event = node.arguments[0];
	if (event === undefined || !ts.isStringLiteralLike(event)) {
		return false;
	}
	if (/(?:^|\.)addEventListener$/u.test(method)) {
		return event.text === "resize";
	}
	return /(?:^|\.)matchMedia$/u.test(method) && /\b(?:width|height|orientation|aspect-ratio)\b/iu.test(event.text);
};

const jsx = (node: ts.Node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node);

// Layers below components never touch the browser or render. Only hooks may use React.
const checkLayer = (
	node: ts.Node,
	checker: ts.TypeChecker,
	fail: (rule: string, fix: string) => void,
	hook: boolean,
) => {
	checkGlobal(node, checker, fail, hook);
	if (jsx(node)) {
		fail(hook ? "no-jsx" : "no-react", "Move JSX to a component.");
	}
};

const checkScript = (source: ts.SourceFile, tokens: ReadonlySet<string>, checker: ts.TypeChecker, report: Report) => {
	const file = source.fileName;
	const fixture = /\.(?:test\.tsx|spec\.ts|stories\.tsx)$/u.test(file);
	const pure = isPure(file);
	const hook = isHooks(file);
	if (!pure && !fixture) {
		checkComponents(source, checker, report);
	}
	const visit = (node: ts.Node) => {
		const line = () => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
		const module = moduleName(node);
		if (module !== undefined && ts.isStringLiteralLike(module)) {
			checkImport(file, module.text, line(), report);
		}
		if (fixture) {
			ts.forEachChild(node, visit);
			return;
		}
		const fail = (rule: string, fix: string) => {
			report(line(), rule, fix);
		};
		if (pure || hook) {
			checkLayer(node, checker, fail, hook);
		}
		if (layoutScript(node, checker)) {
			report(line(), "native-layout", "Use CSS media or container queries for layout.");
		}
		checkMarkup(node, tokens, fail);
		ts.forEachChild(node, visit);
	};
	visit(source);
};

// Bind local names without loading the DOM library or resolving dependencies.
const scripts = (files: ReadonlyMap<string, string>) => {
	const options = { noLib: true, noResolve: true, types: [] };
	const host = ts.createCompilerHost(options);
	host.getSourceFile = (file) => {
		const text = files.get(file);
		return text === undefined ? undefined : ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
	};
	return ts.createProgram(
		[...files.keys()].filter((file) => /\.tsx?$/u.test(file)),
		options,
		host,
	);
};

const collectStyles = (files: ReadonlyMap<string, string>, reporter: (file: string) => Report) => {
	const tokens = new Set<string>();
	const styles = [];
	for (const [file, text] of files) {
		if (!file.endsWith(".css")) {
			continue;
		}
		const root = stylesheet(file, text, reporter(file));
		if (root === undefined) {
			continue;
		}
		styles.push({ file, root });
		if (!isTokens(file)) {
			continue;
		}
		for (const name of declarations(root)) {
			tokens.add(name);
		}
	}
	return { styles, tokens };
};

const readInScripts = (text: string) =>
	[...text.matchAll(/(?:var|getPropertyValue)\(\s*["'`]?(--[\w-]+)/gu)].map(([, name = ""]) => name);

export const checkSources = (files: ReadonlyMap<string, string>) => {
	const issues: string[] = [];
	const reporter =
		(file: string): Report =>
		(line, rule, fix) => {
			issues.push(`${file}:${String(line)} [${rule}] ${fix}`);
		};
	const { styles, tokens } = collectStyles(files, reporter);
	const used = new Set([
		...styles.flatMap(({ root }) => readings(root)),
		...[...files].filter(([file]) => /\.tsx?$/u.test(file)).flatMap(([, text]) => readInScripts(text)),
	]);
	for (const { file, root } of styles) {
		checkStyles(file, root, tokens, reporter(file));
		checkUnread(file, root, used, reporter(file));
	}
	const program = scripts(files);
	const checker = program.getTypeChecker();
	for (const source of program.getSourceFiles()) {
		checkScript(source, tokens, checker, reporter(source.fileName));
	}
	return issues;
};
