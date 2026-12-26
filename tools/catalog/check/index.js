import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";

import { readElements } from "./jsx.js";
import { rules } from "./rules.js";
import { own, text as valueOf } from "./tree.js";

const sources = ["src", "app", "pages", "components", "lib", "styles", "index.html"];
const kinds = new Set([".css", ".html", ".js", ".jsx", ".mdx", ".ts", ".tsx"]);
const left = /^\.|^(?:build|coverage|dist|node_modules|out|public)$|\.(?:d|spec|stories|test)\.\w+$/u;

const walk = (path) => {
	if (!statSync(path).isDirectory()) {
		return kinds.has(extname(path)) ? [path] : [];
	}
	return (
		readdirSync(path)
			// A link in a folder may lead to nothing.
			.filter((name) => !left.test(name) && existsSync(join(path, name)))
			.sort()
			.flatMap((name) => walk(join(path, name)))
	);
};

const escape = (text) => text.replaceAll(".", "\\.");

// The local names of what a file imports from the library and its other entries, such as Action for
// `import { Button as Action }`.
const componentsIn = (source, library) => {
	const from = `from\\s+["']${escape(library)}(?:/\\w+)?["']`;
	const lists = [...source.matchAll(new RegExp(`import\\s+(?:type\\s+)?\\{([^}]*)\\}\\s*${from}`, "gu"))];
	const names = lists.flatMap(([, list]) => [...list.matchAll(/(\w+)(?:\s+as\s+(\w+))?/gu)]);
	const [, space] = new RegExp(`import\\s+\\*\\s+as\\s+(\\w+)\\s+${from}`, "u").exec(source) ?? [];
	const known = new Map(names.map(([, name, local]) => [local ?? name, name]));
	const find = (name) => (name.startsWith(`${space}.`) ? name.slice(space.length + 1) : known.get(name));
	return { find, used: known.size > 0 || space !== undefined };
};

const open = (path, library) => {
	const source = readFileSync(path, "utf8");
	const { find, used } = componentsIn(source, library);
	const elements = used && path.endsWith("x") ? readElements(source) : [];
	return {
		path,
		source,
		used,
		elements: elements.map((element) => Object.assign(element, { component: find(element.name) })),
	};
};

const lineAt = (source, start) => source.slice(0, start).split("\n").length;

const inFile = (file, cwd) =>
	rules()
		.flatMap(({ find, look = false, name, say }) =>
			find(file).map((place) => ({
				look,
				name,
				path: relative(cwd, file.path),
				line: lineAt(file.source, place.start),
				say: typeof say === "string" ? say : say(place),
			})),
		)
		.sort((a, b) => a.line - b.line);

// What every app needs once. Only a check of the whole project can tell that it is missing.
const setup = (files, library) => {
	const themes = files.flatMap((file) => own(file, "Theme"));
	const somewhere = (expression) => files.some(({ source }) => expression.test(source));
	return [
		{
			name: "no-styles",
			missing: !somewhere(new RegExp(`${escape(library)}/styles\\.css`, "u")),
			say: `Nothing loads the look. Import "${library}/styles.css" in the entry file.`,
		},
		{
			name: "no-font",
			missing:
				!somewhere(/dm-sans|DM[ _+]Sans/u) && !themes.some((theme) => /font/iu.test(valueOf(theme, "style"))),
			say: "The font is missing, so everything looks wrong. Install @fontsource-variable/dm-sans and import it in the entry file.",
		},
		{
			name: "no-theme",
			missing: themes.length === 0,
			say: "No Theme around the app. Colors, dark mode and the direction of the text come from it.",
		},
	]
		.filter(({ missing }) => missing)
		.map(({ name, say }) => ({ look: false, name, path: "The project", say }));
};

// Read the pages of a project, or only some of its files and folders, and list what does not fit the guide.
export const check = (library, cwd, paths = []) => {
	const all = paths.length > 0 ? paths : sources.filter((path) => existsSync(join(cwd, path)));
	const files = (all.length > 0 ? all : ["."])
		.flatMap((path) => walk(resolve(cwd, path)))
		.map((path) => open(path, library));
	const pages = files.filter(({ used }) => used);
	const found = pages.flatMap((file) => inFile(file, cwd));
	return {
		count: pages.length,
		found: [...(paths.length > 0 || pages.length === 0 ? [] : setup(files, library)), ...found],
	};
};

const listed = (found) =>
	[...Map.groupBy(found, ({ path }) => path)].flatMap(([path, places]) => [
		path,
		...places.map(({ line, name, say }) => `    ${line === undefined ? "" : `${String(line)}: `}${say} (${name})`),
	]);

const plural = (count, one) => `${String(count)} ${one}${count === 1 ? "" : "s"}`;

export const formatCheck = ({ count, found }, library) => {
	if (count === 0) {
		return `No file imports ${library}. Name the files or folders with your pages.\n`;
	}
	const [fix, look] = [found.filter((one) => !one.look), found.filter((one) => one.look)];
	return [
		...(fix.length > 0 ? ["Fix:", ...listed(fix), ""] : []),
		...(look.length > 0 ? ["Look at these again. There may be a reason:", ...listed(look), ""] : []),
		`${fix.length === 0 ? "Nothing" : String(fix.length)} to fix in ${plural(count, "file")}.`,
		"This reads the code and does not see the page. Go through the review list too, and look at 1440 and 390 px if you can.",
		"",
	].join("\n");
};
