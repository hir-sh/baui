import { extname, posix } from "node:path";

const suppressions =
	/(?:v8|c8|istanbul) ignore|Stryker disable|@ts-nocheck|oxlint-disable|eslint-disable|stylelint-disable|prettier-ignore/iu;

export const checkDirectory = (path: string, entries: number) =>
	entries > 20 ? [`${path}: ${String(entries)} entries. Group related files and folders to keep at most 20.`] : [];

const componentFiles = (path: string, files: ReadonlySet<string>) => {
	const folder = posix.dirname(path);
	if (!/^src\/components\/[a-z][a-z0-9-]*\/[A-Z][a-zA-Z0-9]*$/u.test(folder)) {
		return [`${path}: use src/components/group/Name/Name.tsx`];
	}
	const name = posix.basename(folder);
	const file = posix.basename(path);
	const view = `${name}.tsx`;
	const siblings = ["index.ts", `${name}.css`, `${name}.test.tsx`, `${name}.spec.ts`];
	if (![view, ...siblings, `${name}.stories.tsx`].includes(file) && !/^[a-z]\w*\.ts$/u.test(file)) {
		return [`${path}: match the file name to ${folder}`];
	}
	const required = file === view ? siblings : [view];
	return required
		.map((entry) => `${folder}/${entry}`)
		.filter((entry) => !files.has(entry))
		.map((entry) => `${path}: missing ${entry}`);
};

// Components and their tests live in their folders. Generic hooks are flat files named after the hook.
const placement = (path: string, extension: string, files: ReadonlySet<string>) => {
	if (path.startsWith("src/components/")) {
		return componentFiles(path, files);
	}
	if (path.startsWith("src/hooks/")) {
		const hook = /^use[A-Z][a-zA-Z0-9]*\.ts$/u.test(posix.relative("src/hooks", path));
		return hook ? [] : [`${path}: name generic hooks src/hooks/useName.ts`];
	}
	if (extension === ".tsx" || /\.(?:test|spec)\.ts$/u.test(path)) {
		return [`${path}: keep components and their tests in src/components/group/Name/`];
	}
	return [];
};

export const checkSource = (path: string, text: string, files: ReadonlySet<string>): string[] => {
	const errors: string[] = [];
	const extension = extname(path);
	if (![".ts", ".tsx", ".css"].includes(extension)) {
		return [`${path}: use TypeScript or plain CSS for library code`];
	}
	if (suppressions.test(text)) {
		errors.push(`${path}: remove inline check suppressions`);
	}
	if (extension === ".css" && text.trimEnd().split("\n").length > 250) {
		errors.push(`${path}: split stylesheets over 250 lines`);
	}
	errors.push(...placement(path, extension, files));
	return errors;
};
