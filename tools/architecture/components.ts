import { posix } from "node:path";

import ts from "typescript";

import { barrelPaths } from "../storybookCoverage.ts";
import type { Report } from "./imports.ts";

const runtimeExport = (symbol: ts.Symbol) => {
	if (symbol.flags & ts.SymbolFlags.Alias) {
		return symbol.declarations?.some((node) => !ts.isTypeOnlyImportOrExportDeclaration(node)) === true;
	}
	return Boolean(symbol.flags & ts.SymbolFlags.Value);
};

const barrel = (node: ts.Statement): node is ts.ExportDeclaration =>
	ts.isExportDeclaration(node) && node.moduleSpecifier !== undefined;

const exportsOf = (source: ts.SourceFile, checker: ts.TypeChecker) => {
	const module = checker.getSymbolAtLocation(source);
	return module ? checker.getExportsOfModule(module).filter(runtimeExport) : [];
};

const typeOnly = (node: ts.ExportDeclaration) =>
	node.isTypeOnly ||
	(node.exportClause !== undefined &&
		ts.isNamedExports(node.exportClause) &&
		node.exportClause.elements.every((entry) => entry.isTypeOnly));

const checkView = (source: ts.SourceFile, values: ts.Symbol[], report: Report) => {
	const name = posix.parse(source.fileName).name;
	const assignment = source.statements.find(ts.isExportAssignment);
	if (!/^src\/components\/[a-z][a-z0-9-]*\/([A-Z][a-zA-Z0-9]*)\/\1\.tsx$/u.test(source.fileName)) {
		report(1, "component-path", "Use src/components/group/Name/Name.tsx for each component.");
	} else if (
		values.length !== 1 ||
		values[0]?.name !== "default" ||
		assignment?.expression.getText(source) !== name ||
		source.statements.some((node) => barrel(node) && !typeOnly(node))
	) {
		report(1, "component-export", `Use export default ${name}. Move other components to their own folders.`);
	}
};

const localDefault = (entry: ts.ExportDeclaration, name: string) => {
	if (
		!entry.moduleSpecifier ||
		!ts.isStringLiteral(entry.moduleSpecifier) ||
		entry.moduleSpecifier.text !== `./${name}`
	) {
		return false;
	}
	const clause = entry.exportClause;
	if (!clause || !ts.isNamedExports(clause)) {
		return false;
	}
	const values = clause.elements.filter((item) => !item.isTypeOnly);
	return values.length === 1 && values.every((item) => item.name.text === "default" && !item.propertyName);
};

// What the package offers: everything, and apart from it what needs a package of its own.
const entries: ReadonlySet<string> = new Set(barrelPaths);

const validIndex = (source: ts.SourceFile) => {
	const lines = source.statements.filter(barrel);
	if (lines.length !== source.statements.length) {
		return false;
	}
	if (entries.has(source.fileName)) {
		return true;
	}
	const name = posix.basename(posix.dirname(source.fileName));
	const runtime = lines.filter((node) => !typeOnly(node));
	return runtime.length === 1 && runtime.every((entry) => localDefault(entry, name));
};

export const checkComponents = (source: ts.SourceFile, checker: ts.TypeChecker, report: Report) => {
	const path = source.fileName;
	const values = exportsOf(source, checker);
	if (path.endsWith(".tsx")) {
		checkView(source, values, report);
		return;
	}
	if (entries.has(path) || /^src\/components\/.*\/index\.ts$/u.test(path)) {
		if (!validIndex(source)) {
			report(1, "component-index", "Keep index.ts for re-exports. Re-export the local component as default.");
		}
		return;
	}
	for (const value of values) {
		if (/^[A-Z]/u.test(value.name) || value.name === "default") {
			report(
				1,
				"component-file",
				`Move ${value.name} to a named .tsx file. Use lower camel case for helper values.`,
			);
		}
	}
};
