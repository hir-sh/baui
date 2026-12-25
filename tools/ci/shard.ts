import { globSync, statSync } from "node:fs";
import { join } from "node:path";

const parse = (spec: string) => {
	const match = /^(?<index>[1-9]\d*)\/(?<count>[1-9]\d*)$/u.exec(spec);
	const index = Number(match?.groups?.["index"]);
	const count = Number(match?.groups?.["count"]);
	if (!(index <= count)) {
		throw new Error(`Invalid shard "${spec}". Use index/count, such as 2/5.`);
	}
	return { count, index };
};

// CI splits mutation testing and the browser specs over parallel jobs. A spec like "2/5" takes every
// fifth file of the list, starting with the second, so the shards cover each file exactly once. The
// largest files come first, because by name every other file is a short index.ts, and some shards
// would get nearly all the work. Files of one size keep the order of their names. Without a spec, Stryker and Playwright get the patterns unchanged and use every file. The
// browser report works out with it which files a shard has to run.
export const shard = (patterns: string[], spec: string | undefined, cwd = process.cwd()): string[] => {
	if (spec === undefined || spec === "") {
		return patterns;
	}
	const { count, index } = parse(spec);
	const { exclude = [], include = [] } = Object.groupBy(patterns, (pattern) =>
		pattern.startsWith("!") ? "exclude" : "include",
	);
	const negated = exclude.map((pattern) => pattern.slice(1));
	const files = globSync(include, { cwd, exclude: negated })
		.sort()
		.map((file) => ({ file, size: statSync(join(cwd, file)).size }))
		.sort((one, other) => other.size - one.size);
	const picked = files.filter((_, position) => position % count === index - 1).map(({ file }) => file);
	if (!picked.length) {
		throw new Error(`Shard ${spec} has no files out of ${String(files.length)}`);
	}
	return picked;
};
