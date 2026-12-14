import { posix } from "node:path";

import ts from "typescript";

export type Report = (line: number, rule: string, fix: string) => void;

const layer = (path: string) => path.split("/")[1]?.replace(/\.(?:css|[jt]sx?)$/u, "");

export const isTokens = (path: string) => layer(path) === "tokens";

export const isPure = (path: string) => isTokens(path) || layer(path) === "shared";

const targetPath = (file: string, specifier: string) => {
	if (specifier.startsWith(".")) {
		return posix.join(posix.dirname(file), specifier);
	}
	if (specifier === "agentic-ui") {
		return "src/index";
	}
	return posix.normalize(specifier.replace(/^(?:@|agentic-ui)\//u, "src/"));
};

const crossesComponent = (file: string, target: string) => {
	if (layer(target) !== "components") {
		return false;
	}
	const [, , component, ...parts] = target.split("/");
	if (component === undefined || file.startsWith(`src/components/${component}/`)) {
		return false;
	}
	return parts.length > 0 && !/^index(?:\.[jt]sx?)?$/u.test(parts.join("/"));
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
	return layer(file) === "components" && layer(target) === "index";
};

export const checkImport = (file: string, specifier: string, line: number, report: Report) => {
	const target = targetPath(file, specifier);
	if (/^(?:tests|tools|e2e|ref)\//u.test(target)) {
		report(line, "library-only", `Remove ${specifier}. Keep repository helpers outside the library.`);
	} else if (/(?:^|[./])(?:demos?|examples?|playground|stories)(?:[./]|$)/u.test(target)) {
		report(line, "no-demo", `Remove the demo dependency ${specifier} from library code.`);
	} else if (isPure(file) && /^react(?:-dom)?(?:\/|$)/u.test(specifier)) {
		report(line, "no-react", "Keep React imports in components. Pass plain values to helpers.");
	} else if (wrongLayer(file, target)) {
		report(line, "layer", `Remove ${specifier}. Depend only on the same or a lower layer.`);
	} else if (crossesComponent(file, target)) {
		report(line, "component-api", `Replace ${specifier} with the component's index export.`);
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
