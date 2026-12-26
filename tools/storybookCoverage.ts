import { readFileSync } from "node:fs";
import { join, posix } from "node:path";

import ts from "typescript";

/** What the package offers: everything, and apart from it what needs a package of its own. */
export const barrelPaths = ["src/index.ts", "src/editor.ts"] as const;

export const readBarrels = (cwd = ".") => barrelPaths.map((path) => readFileSync(join(cwd, path), "utf8")).join("\n");

/** Components start with a capital letter. Other runtime exports, such as tokens, have no props or preview. */
export const isComponent = (entry: { name: string; runtime: boolean }) => entry.runtime && /^[A-Z]/u.test(entry.name);

const componentExports = (statement: ts.Statement) => {
	if (!ts.isExportDeclaration(statement) || statement.isTypeOnly) {
		return undefined;
	}
	const { exportClause, moduleSpecifier } = statement;
	if (!moduleSpecifier || !ts.isStringLiteral(moduleSpecifier) || !exportClause || !ts.isNamedExports(exportClause)) {
		return undefined;
	}
	const folder = posix.normalize(moduleSpecifier.text.replace(/^@\//u, ""));
	return folder.startsWith("components/") ? { folder, elements: exportClause.elements } : undefined;
};

// Read the live barrels so a new export is checked before the catalog is refreshed.
export const storyPaths = (text: string) => {
	const source = ts.createSourceFile("src/index.ts", text, ts.ScriptTarget.Latest);
	const paths = new Map<string, string>();
	for (const statement of source.statements) {
		const entry = componentExports(statement);
		if (!entry) {
			continue;
		}
		for (const item of entry.elements) {
			if (!item.isTypeOnly) {
				paths.set(item.name.text, `src/${entry.folder}/${posix.basename(entry.folder)}.stories.tsx`);
			}
		}
	}
	return paths;
};

const record = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null;

const matches = (story: Record<string, unknown>, path: string, name: string) =>
	story["type"] === "story" &&
	story["exportName"] === name &&
	story["importPath"] === `./${path}` &&
	story["componentPath"] === `./${path.replace(/\.stories\.tsx$/u, ".tsx")}`;

const findStory = (index: unknown, path: string, name: string) => {
	if (!record(index) || !record(index["entries"])) {
		throw new Error("Missing Storybook index");
	}
	for (const [id, story] of Object.entries(index["entries"])) {
		if (!record(story) || !matches(story, path, name)) {
			continue;
		}
		const tags = story["tags"];
		if (Array.isArray(tags) && tags.includes("dev")) {
			return id;
		}
	}
	return undefined;
};

export const storyId = (index: unknown, path: string, name = "Playground") => {
	const id = findStory(index, path, name);
	if (id === undefined) {
		throw new Error(`Missing Storybook example: ${path} (${name})`);
	}
	return id;
};

export const checkRows = (
	name: string,
	props: string[],
	native: (string | undefined)[],
	rows: { name: string | null; editable: boolean }[],
) => {
	const shown = new Map(rows.map((row) => [row.name, row.editable]));
	const expected = [...props, ...native];
	const absent = expected.filter((prop) => prop === undefined || !shown.has(prop));
	const readOnly = props.filter((prop) => shown.get(prop) === false);
	if (absent.length || readOnly.length) {
		throw new Error(`${name}: missing rows [${absent.join(", ")}], missing controls [${readOnly.join(", ")}]`);
	}
	return expected.length;
};
