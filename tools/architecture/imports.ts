import { posix } from "node:path";

import ts from "typescript";

export type Report = (line: number, rule: string, fix: string) => void;

const layer = (path: string) => path.split("/")[1]?.replace(/\.(?:css|[jt]sx?)$/u, "");

export const isTokens = (path: string) => layer(path) === "tokens";

export const isPure = (path: string) => isTokens(path) || layer(path) === "shared";

// Generic React hooks sit between the pure layers and components.
export const isHooks = (path: string) => layer(path) === "hooks";

const targetPath = (file: string, specifier: string) => {
	if (specifier.startsWith(".")) {
		return posix.join(posix.dirname(file), specifier);
	}
	if (specifier === "baui") {
		return "src/index";
	}
	return posix.normalize(specifier.replace(/^(?:@|baui)\//u, "src/"));
};

const crossesComponent = (file: string, target: string) => {
	if (layer(target) !== "components") {
		return false;
	}
	if (posix.dirname(file) === posix.dirname(target)) {
		return false;
	}
	return !/^src\/components\/[a-z][a-z0-9-]*\/[A-Z][a-zA-Z0-9]*(?:\/index)?(?:\.[cm]?[jt]sx?)?\/?$/u.test(target);
};

const wrongLayer = (file: string, target: string) => {
	if (!target.startsWith("src/")) {
		return false;
	}
	if (isTokens(file)) {
		return !isTokens(target);
	}
	if (isPure(file)) {
		return !isPure(target);
	}
	if (isHooks(file)) {
		return !isPure(target) && !isHooks(target);
	}
	return layer(file) === "components" && ["index", "editor"].includes(layer(target) ?? "");
};

const parentImport = (file: string, specifier: string) => !file.endsWith(".css") && specifier.split("/").includes("..");

const testDependency = (file: string, target: string) =>
	!/\.(?:test\.tsx|spec\.ts)$/u.test(file) &&
	(/^(?:@?tests|tools|@?e2e|ref)\//u.test(target) || /\.(?:test|spec)(?:\.|$)/u.test(target));

const checkPath = (file: string, specifier: string, line: number, report: Report) => {
	if (file.endsWith(".css") || !/^(?:\.|@(?:e2e|tests|stories)?|baui)\//u.test(specifier)) {
		return;
	}
	const short = specifier
		.replace(/\/$/u, "")
		.replace(/\.[cm]?[jt]sx?$/u, "")
		.replace(/\/index$/u, "");
	if (short !== specifier) {
		report(line, "import-path", `Use ${short} without a script extension, index or trailing slash.`);
	}
};

const demoDependency = (file: string, target: string) =>
	!file.endsWith(".stories.tsx") &&
	/(?:^|[./])(?:demos?|examples?|playground|@?stories|@?storybook)(?:[./]|$)/u.test(target);

export const checkImport = (file: string, specifier: string, line: number, report: Report) => {
	const target = targetPath(file, specifier);
	if (testDependency(file, target)) {
		report(line, "library-only", `Remove ${specifier}. Keep repository helpers outside the library.`);
	} else if (demoDependency(file, target)) {
		report(line, "no-demo", `Remove the demo dependency ${specifier} from library code.`);
	} else if (isPure(file) && /^(?:react(?:-dom)?|@tiptap\/react)(?:\/|$)/u.test(specifier)) {
		report(line, "no-react", "Keep React imports in components. Pass plain values to helpers.");
	} else if (wrongLayer(file, target)) {
		report(line, "layer", `Remove ${specifier}. Depend only on the same or a lower layer.`);
	} else if (crossesComponent(file, target)) {
		report(line, "component-api", `Replace ${specifier} with @/components/group/Name.`);
	} else if (parentImport(file, specifier)) {
		report(line, "source-alias", `Use ${target.replace(/^src\//u, "@/")} instead of ${specifier}.`);
	} else {
		checkPath(file, specifier, line, report);
	}
};

const importArgument = (node: ts.CallExpression) => {
	const callee = node.expression;
	if (callee.kind === ts.SyntaxKind.ImportKeyword || callee.getText() === "require") {
		return node.arguments[0];
	}
	return undefined;
};

export const moduleName = (node: ts.Node) => {
	if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
		return node.moduleSpecifier;
	}
	if (ts.isCallExpression(node)) {
		return importArgument(node);
	}
	if (ts.isExternalModuleReference(node)) {
		return node.expression;
	}
	if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
		return node.argument.literal;
	}
	return undefined;
};
