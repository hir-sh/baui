// Static signals from a generated app. They approximate how much of the screen BAUI draws.

const packagePattern = /@hir-sh\/baui|@local\/baui/u;

// Map local names to exports for `import { A, B as C }`. Type-only names are harmless: JSX never uses them.
const namedImports = (clause: string) =>
	[...clause.matchAll(/\{([^}]*)\}/gu)].flatMap((list) =>
		[...String(list[1]).matchAll(/(\w+)(?:\s+as\s+(\w+))?/gu)].map(
			([, original, alias]) => [alias ?? String(original), String(original)] as const,
		),
	);

const importsFrom = (source: string) => {
	const clauses = [...source.matchAll(/import\s+([^;]+?)\s+from\s+["']([^"']+)["']/gu)]
		.filter((match) => packagePattern.test(String(match[2])))
		.map((match) => String(match[1]));
	return {
		named: new Map(clauses.flatMap(namedImports)),
		namespaces: new Set(
			clauses.flatMap((clause) => [...clause.matchAll(/\*\s+as\s+(\w+)/gu)].map((match) => String(match[1]))),
		),
	};
};

const jsxTags = (source: string) => [...source.matchAll(/<([A-Za-z][\w.]*)[\s/>]/gu)].map((match) => String(match[1]));

const componentName = (tag: string, scope: ReturnType<typeof importsFrom>) => {
	const member = /(\w+)\.(.+)/u.exec(tag);
	if (member === null) {
		return scope.named.get(tag);
	}
	return scope.namespaces.has(String(member[1])) ? member[2] : undefined;
};

const isIntrinsic = (tag: string) => /^[a-z]/u.test(tag) && !tag.includes(".");

const colorPattern = /#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\(/giu;

const countMatches = (text: string, pattern: RegExp) => [...text.matchAll(pattern)].length;

const cssLines = (css: string) =>
	css
		.replaceAll(/\/\*[\s\S]*?\*\//gu, "")
		.split("\n")
		.filter((line) => line.trim() !== "" && !line.trimStart().startsWith("@import")).length;

const scripts = (files: Record<string, string>) => Object.entries(files).filter(([path]) => /\.[jt]sx?$/u.test(path));

const styles = (files: Record<string, string>) => Object.entries(files).filter(([path]) => path.endsWith(".css"));

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Count JSX elements drawn by the library and by plain HTML.
const tally = (sources: string[], known: ReadonlySet<string>) => {
	const used = new Map<string, number>();
	const html: string[] = [];
	for (const source of sources) {
		const scope = importsFrom(source);
		for (const tag of jsxTags(source)) {
			const name = componentName(tag, scope);
			if (name !== undefined && known.has(name)) {
				used.set(name, (used.get(name) ?? 0) + 1);
			} else if (isIntrinsic(tag)) {
				html.push(tag);
			}
		}
	}
	return { used, html };
};

export const analyzeSource = (files: Record<string, string>, exports: readonly string[]) => {
	const { html, used } = tally(
		scripts(files).map(([, source]) => source),
		new Set(exports),
	);
	const intrinsic = html.length;
	const layoutWrappers = html.filter((tag) => tag === "div" || tag === "span").length;
	const script = scripts(files).map(([, source]) => source);
	const css = styles(files).map(([, source]) => source);
	const components = sum([...used.values()]);
	return {
		bauiComponents: [...used.keys()].sort(),
		bauiElements: components,
		htmlElements: intrinsic,
		divsAndSpans: layoutWrappers,
		bauiShare: components + intrinsic === 0 ? 0 : Math.round((components / (components + intrinsic)) * 100) / 100,
		inlineStyles: sum(script.map((source) => countMatches(source, /\bstyle=\{/gu))),
		classNames: sum(script.map((source) => countMatches(source, /\bclassName=/gu))),
		cssLines: sum(css.map(cssLines)),
		colorLiterals: sum([...script, ...css].map((source) => countMatches(source, colorPattern))),
		sourceLines: sum([...script, ...css].map((source) => source.split("\n").length)),
	};
};

export type SourceSummary = ReturnType<typeof analyzeSource>;

export const addedDependencies = (names: readonly string[], baseline: readonly string[]) =>
	names.filter((name) => !baseline.includes(name) && !packagePattern.test(name)).sort();
