import { existsSync } from "node:fs";
import { join } from "node:path";

import ts from "typescript";

// What apps import from the package, and what they import from an entry of its own.
const modules = [
	{ entry: undefined, file: "index.d.ts" },
	{ entry: "editor", file: "editor.d.ts" },
];

const moduleApi = (program: ts.Program, file: string) => {
	const checker = program.getTypeChecker();
	const source = program.getSourceFile(file);
	const mod = source && checker.getSymbolAtLocation(source);
	if (!mod) {
		throw new Error(`Missing module: ${file}`);
	}
	const namespace = checker.getTypeOfSymbolAtLocation(mod, source);
	return checker.getExportsOfModule(mod).map((item) => {
		const target = item.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(item) : item;
		const value = namespace.getProperty(item.name);
		return {
			name: item.name,
			target,
			value: value && checker.getTypeOfSymbolAtLocation(value, source),
			type: target.flags & ts.SymbolFlags.Type ? checker.getDeclaredTypeOfSymbol(target) : undefined,
		};
	});
};

/** The declarations of every entry. A release from before an entry has none of it. */
export const entryFiles = (directory: string) =>
	modules.map(({ file }) => join(directory, file)).filter((path) => existsSync(path));

/** The exports of every entry. */
export const packageApi = (program: ts.Program, directory: string) =>
	modules
		.filter(({ file }) => existsSync(join(directory, file)))
		.flatMap(({ entry, file }) => {
			const path = join(directory, file);
			return moduleApi(program, path).map((item) => ({ ...item, entry, file: path }));
		});

export type Api = ReturnType<typeof packageApi>;
