import { deepStrictEqual } from "node:assert";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

import ts from "typescript";

import { catalog } from "./catalog.ts";
import { baseline, checkBreaking } from "./release.ts";
import { compareTypes } from "./types.ts";
import { usage } from "./usage.ts";

const apiPath = "api/public.json";
const catalogPath = "api/catalog.json";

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

type Api = ReturnType<typeof moduleApi>;

// Text has only the methods of the language, also as one side of a union.
const isText = (shape: ts.Type) =>
	(shape.isUnion() ? shape.types : [shape]).some(({ flags }) => (flags & ts.TypeFlags.StringLike) !== 0);

// What a list holds matters, not the methods every list has.
const held = (shape: ts.Type | undefined, checker: ts.TypeChecker) =>
	shape && checker.isArrayLikeType(shape) ? shape.getNumberIndexType() : shape;

const publicShape = (item: Api[number], checker: ts.TypeChecker) => {
	const first = item.value?.getCallSignatures()[0]?.parameters[0];
	const shape = held(first ? checker.getTypeOfSymbol(first) : (item.type ?? item.value), checker);
	if (!shape || !(shape.flags & (ts.TypeFlags.Object | ts.TypeFlags.Intersection | ts.TypeFlags.Union))) {
		return undefined;
	}
	return isText(shape) ? undefined : shape;
};

const members = (item: Api[number], checker: ts.TypeChecker) => publicShape(item, checker)?.getProperties() ?? [];

// Of an entry that is an option or a group of options, also list what only some of them have, each name once.
const parts = (type: ts.Type) => {
	const all = [type, ...(type.isUnion() ? type.types : [])].flatMap((branch) => branch.getProperties());
	return all.filter(({ name }, index) => all.findIndex((part) => part.name === name) === index);
};

const isNative = (prop: ts.Symbol) =>
	prop.declarations?.every((node) => node.getSourceFile().fileName.includes("/@types/react/")) === true;

const catalogEntry = (item: Api[number], checker: ts.TypeChecker, directory: string) => {
	const { name, target, type, value } = item;
	const flags: ts.TypeFormatFlags = ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.InTypeAlias;
	// A prop that redeclares a native one also has the comment from React's types, which says less than its own.
	const describe = (symbol: ts.Symbol) =>
		ts
			.displayPartsToString(symbol.getDocumentationComment(checker))
			.replace(/^Defines a string value that labels the current element\.\n(?=\S)/u, "");
	const field = (prop: ts.Symbol, location?: ts.Node) => ({
		name: prop.name,
		optional: (prop.flags & ts.SymbolFlags.Optional) !== 0,
		type: checker.typeToString(
			location ? checker.getTypeOfSymbolAtLocation(prop, location) : checker.getTypeOfSymbol(prop),
			undefined,
			ts.TypeFormatFlags.NoTruncation,
		),
		description: describe(prop),
	});
	const nestedFields = (prop: ts.Symbol) => {
		const nested = checker.getTypeOfSymbol(prop).getNonNullableType();
		const fields = parts(nested.getNumberIndexType() ?? nested).filter(
			(child) =>
				child.declarations?.some(
					(node) => !relative(directory, node.getSourceFile().fileName).startsWith(".."),
				) === true,
		);
		return fields.length > 0 ? fields.map((child) => field(child, child.valueDeclaration)) : undefined;
	};
	// Keep related props together. Reading an optional `never` as a value would turn it into `undefined`.
	const shape = publicShape(item, checker);
	const variants =
		shape?.isUnion() === true
			? shape.types.map((branch) =>
					branch
						.getProperties()
						.filter((prop) => prop !== shape.getProperty(prop.name))
						.map((prop) => ({ ...field(prop, prop.valueDeclaration), native: isNative(prop) })),
				)
			: [];
	return {
		name,
		runtime: value !== undefined,
		description: describe(target),
		usage: usage(target),
		signature: value && checker.typeToString(value, undefined, flags),
		type: type && checker.typeToString(type, undefined, flags),
		properties: (shape?.getProperties() ?? []).map((prop) => {
			const native = isNative(prop);
			return {
				...field(prop),
				native,
				fields: native ? undefined : nestedFields(prop),
				variants: variants.some((branch) => branch.some((part) => part.name === prop.name))
					? variants
					: undefined,
			};
		}),
	};
};

const report = (program: ts.Program, directory: string) => {
	const printer = ts.createPrinter({ removeComments: true, newLine: ts.NewLineKind.LineFeed });
	const files: Record<string, string> = {};
	for (const source of program.getSourceFiles()) {
		const path = relative(directory, source.fileName).split(sep).join("/");
		if (!path.startsWith("../") && path.endsWith(".d.ts")) {
			files[path] = printer.printFile(source).trim();
		}
	}
	return files;
};

const restore = (directory: string, text: string) => {
	const files: unknown = JSON.parse(text);
	if (files === null || typeof files !== "object" || !("index.d.ts" in files)) {
		throw new Error(`Missing index.d.ts in baseline ${apiPath}`);
	}
	for (const [path, contents] of Object.entries(files)) {
		const file = resolve(directory, path);
		if (!file.startsWith(directory + sep) || !file.endsWith(".d.ts") || typeof contents !== "string") {
			throw new Error(`Invalid declaration in ${apiPath}: ${path}`);
		}
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, contents);
	}
};

const compatibleValue = (checker: ts.TypeChecker, old: Api[number], next: Api[number]) => {
	if (!old.value) {
		return true;
	}
	if (!next.value || !checker.isTypeAssignableTo(next.value, old.value)) {
		return false;
	}
	// Structural assignability alone misses removed optional keys in JSX and object literals.
	const names = new Set(members(next, checker).map((prop) => prop.name));
	return members(old, checker).every((prop) => names.has(prop.name));
};

const incompatible = (program: ts.Program, earlier: string, entry: string) => {
	const checker = program.getTypeChecker();
	const previous = moduleApi(program, earlier);
	const current = moduleApi(program, entry);
	const compatibleType = compareTypes(program, previous, current, entry);
	return previous
		.filter((old) => {
			const next = current.find((item) => item.name === old.name);
			return !next || !compatibleValue(checker, old, next) || !compatibleType(old, next);
		})
		.map((old) => old.name);
};

const compile = (roots: string[], libs: string[] | undefined) => {
	const program = ts.createProgram(roots, {
		// Tests load a small library and trust it. Skipping its check in the package run would reorder the catalog's unions.
		...(libs === undefined ? {} : { lib: libs, skipDefaultLibCheck: true }),
		module: ts.ModuleKind.NodeNext,
		target: ts.ScriptTarget.ES2024,
		strict: true,
		exactOptionalPropertyTypes: true,
		noUncheckedSideEffectImports: true,
		resolveJsonModule: true,
		noEmit: true,
		types: [],
	});
	const errors = ts.getPreEmitDiagnostics(program);
	if (errors.length > 0) {
		throw new Error(
			ts.formatDiagnostics(errors, {
				getCanonicalFileName: (file) => file,
				getCurrentDirectory: () => process.cwd(),
				getNewLine: () => "\n",
			}),
		);
	}
	return program;
};

export const inspectApi = (directory: string, consumer: string, previous?: string, libs?: string[]) => {
	const entry = join(directory, "index.d.ts");
	const old = join(dirname(consumer), "previous");
	const earlier = join(old, "index.d.ts");
	const roots = [consumer];
	if (previous !== undefined) {
		restore(old, previous);
		roots.push(earlier);
	}
	const program = compile(roots, libs);
	const checker = program.getTypeChecker();
	const current = moduleApi(program, entry);
	const changes = previous === undefined ? [] : incompatible(program, earlier, entry);
	const entries = current.map((item) => catalogEntry(item, checker, directory));
	entries.sort((a, b) => a.name.localeCompare(b.name, "en"));
	return {
		changes,
		files: report(program, directory),
		catalog: catalog(entries),
	};
};

const snapshot = (path: string, data: unknown) => {
	const text = JSON.stringify(data, null, 2);
	deepStrictEqual(
		JSON.parse(readFileSync(path, "utf8")),
		JSON.parse(text),
		`${path} drift. Review the API and run node tools/pack.ts --update-api after build.`,
	);
};

export const updateApi = () => {
	const result = inspectApi(resolve("dist"), resolve("dist/index.d.ts"));
	writeFileSync(apiPath, `${JSON.stringify(result.files, null, "\t")}\n`);
	writeFileSync(catalogPath, `${JSON.stringify(result.catalog, null, "\t")}\n`);
};

export const checkApi = (directory: string, consumer: string) => {
	const base = baseline();
	const result = inspectApi(directory, consumer, base?.report);
	// The separate conventions job checks the title on every edit, including after a failed title.
	if (base) {
		checkBreaking(result.changes, base.subjects, process.env["PR_TITLE"]);
	}
	snapshot(apiPath, result.files);
	snapshot(catalogPath, result.catalog);
	return result.catalog;
};
