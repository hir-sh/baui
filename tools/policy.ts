import { extname } from "node:path";

const suppressions =
	/(?:v8|c8|istanbul) ignore|Stryker disable|@ts-nocheck|oxlint-disable|eslint-disable|stylelint-disable|prettier-ignore/iu;

const requiredTests = (path: string): string[] => {
	const name = path.slice("src/".length, -".tsx".length);
	return [`tests/${name}.test.tsx`, `e2e/${name}.spec.ts`];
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
	if (extension === ".tsx") {
		for (const test of requiredTests(path)) {
			if (!files.has(test)) {
				errors.push(`${path}: missing ${test}`);
			}
		}
	}
	return errors;
};
