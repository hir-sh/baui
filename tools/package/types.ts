import ts from "typescript";

interface Exported {
	name: string;
	/** The name of the entry that has it. The main one has none. */
	entry: string | undefined;
	/** The declarations of that entry. */
	file: string;
	target: ts.Symbol;
	type: ts.Type | undefined;
}

interface Probe {
	/** The type of the previous release. */
	old: Exported;
	/** The line that loads the current entry. */
	load: string;
	/** Declaration file of the old type. */
	file: string;
	/** Name and text of each type alias to add to that file. */
	uses: { alias: string; text: string }[];
}

// Compares lists of names, because TypeScript cannot look up `[Symbol.iterator]` by the name it lists. Text has that one.
const compatible = (checker: ts.TypeChecker, old: ts.Type, next: ts.Type) => {
	const names = new Set(next.getProperties().map(({ name }) => name));
	return (
		checker.isTypeAssignableTo(old, next) &&
		checker.isTypeAssignableTo(next, old) &&
		old.getProperties().every(({ name }) => names.has(name))
	);
};

const declarationOf = ({ target }: Exported) =>
	target.declarations?.find((node) => ts.isInterfaceDeclaration(node) || ts.isTypeAliasDeclaration(node));

const isGeneric = (item: Exported) => declarationOf(item)?.typeParameters !== undefined;

// Every declaration owns its type parameters, so `Column<Row>` never matches the `Column<Row>` of another
// release. An alias beside the old declaration repeats its parameters and applies both types to them. There is
// one alias with all arguments, and one for each shorter list that defaults allow.
const probe = (
	old: Exported,
	next: Exported,
	node: ts.InterfaceDeclaration | ts.TypeAliasDeclaration,
	index: number,
): Probe => {
	const source = node.getSourceFile();
	const { typeParameters } = node;
	const declared = typeParameters ? `<${source.text.slice(typeParameters.pos, typeParameters.end)}>` : "";
	const names = (typeParameters ?? []).map((parameter) => parameter.name.text);
	const required = (typeParameters ?? []).filter((parameter) => parameter.default === undefined).length;
	const uses = Array.from({ length: names.length - required + 1 }, (_, extra) => {
		const alias = `$${String(index)}_${String(extra)}`;
		const given = names.slice(0, required + extra).join(", ");
		const list = given && `<${given}>`;
		return {
			alias,
			text: `export type ${alias}${declared} = [${node.name.text}${list}, $next${String(index)}.${old.name}${list}];`,
		};
	});
	const current = JSON.stringify(next.file.replace(/\.d\.ts$/u, ".js"));
	return { old, load: `import type * as $next${String(index)} from ${current};`, file: source.fileName, uses };
};

const addProbes = (program: ts.Program, probes: Probe[]) => {
	const added = new Map<string, string[]>();
	for (const { file, load, uses } of probes) {
		added.set(file, [...(added.get(file) ?? [""]), load, ...uses.map(({ text }) => text)]);
	}
	const options = program.getCompilerOptions();
	return ts.createProgram({
		rootNames: program.getRootFileNames(),
		options,
		oldProgram: program,
		host: {
			...ts.createCompilerHost(options),
			getSourceFile: (file, language) => {
				const source = program.getSourceFile(file);
				const lines = added.get(file);
				return source && lines ? ts.createSourceFile(file, source.text + lines.join("\n"), language) : source;
			},
		},
	});
};

// TypeScript itself checks the number of arguments, constraints and defaults of each use.
const fittingAliases = (program: ts.Program, file: string) => {
	const checker = program.getTypeChecker();
	const source = program.getSourceFile(file);
	const statements: readonly ts.Statement[] = source?.statements ?? [];
	const aliases = statements
		.filter((node) => ts.isTypeAliasDeclaration(node))
		.filter((node) => node.name.text.startsWith("$"));
	const errors = program.getSemanticDiagnostics(source);
	const within = (node: ts.Node, { start = 0 }: ts.Diagnostic) => start >= node.pos && start < node.end;
	const stray = errors.find((error) => !aliases.some((node) => within(node, error)));
	if (stray) {
		throw new Error(`Can't compare ${file}: ${ts.flattenDiagnosticMessageText(stray.messageText, "\n")}`);
	}
	return aliases
		.filter((node) => {
			const uses: readonly ts.TypeNode[] = ts.isTupleTypeNode(node.type) ? node.type.elements : [];
			const [old, next] = uses.map((use) => checker.getTypeFromTypeNode(use));
			const valid = !errors.some((error) => within(node, error));
			return valid && old !== undefined && next !== undefined && compatible(checker, old, next);
		})
		.map((node) => node.name.text);
};

const compareGenerics = (program: ts.Program, probes: Probe[]) => {
	const extended = addProbes(program, probes);
	const files = new Set(probes.map(({ file }) => file));
	const fitting = new Set([...files].flatMap((file) => fittingAliases(extended, file)));
	return new Map(probes.map(({ old, uses }) => [old, uses.every(({ alias }) => fitting.has(alias))]));
};

/** Tells whether code written for a type of the previous release still fits the type of the same name in the same entry. */
export const compareTypes = (program: ts.Program, previous: Exported[], current: Exported[]) => {
	const checker = program.getTypeChecker();
	const probes = previous.flatMap((old, index) => {
		const next = current.find((item) => item.name === old.name && item.entry === old.entry);
		const node = declarationOf(old);
		// Both releases share the types of other packages, so those compare as they are.
		if (!next || !node || program.isSourceFileFromExternalLibrary(node.getSourceFile())) {
			return [];
		}
		return isGeneric(old) || isGeneric(next) ? [probe(old, next, node, index)] : [];
	});
	const generics = probes.length > 0 ? compareGenerics(program, probes) : undefined;
	return (old: Exported, next: Exported) => {
		if (!old.type || !next.type) {
			return !old.type;
		}
		return generics?.get(old) ?? compatible(checker, old.type, next.type);
	};
};
