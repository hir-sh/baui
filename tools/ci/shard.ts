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

const sizeOf = (path: string) => statSync(path).size;

const byWeight = (patterns: string[], cwd: string, weigh: (path: string) => number) => {
	const { exclude = [], include = [] } = Object.groupBy(patterns, (pattern) =>
		pattern.startsWith("!") ? "exclude" : "include",
	);
	const negated = exclude.map((pattern) => pattern.slice(1));
	return globSync(include, { cwd, exclude: negated })
		.sort()
		.map((file) => ({ file, weight: weigh(join(cwd, file)) }))
		.sort((one, other) => other.weight - one.weight);
};

const deal = (files: { file: string; weight: number }[], count: number) => {
	const shards = Array.from({ length: count }, () => ({ files: [] as string[], work: 0 }));
	for (const { file, weight } of files) {
		const least = shards.reduce((one, other) => (other.work < one.work ? other : one));
		least.files.push(file);
		least.work += weight;
	}
	return shards;
};

// CI splits mutation testing and the browser specs over parallel jobs. A spec like "2/5" takes the second of five
// shards. The heaviest files come first, and each goes to the shard with the least work so far, so the shards take
// about as long and cover each file exactly once. Files of one weight keep the order of their names. Without a spec,
// Stryker and Playwright get the patterns unchanged and use every file. The browser report works out with it which
// files a shard has to run.
export const shard = (
	patterns: string[],
	spec: string | undefined,
	{ cwd = process.cwd(), weigh = sizeOf }: { cwd?: string; weigh?: (path: string) => number } = {},
): string[] => {
	if (spec === undefined || spec === "") {
		return patterns;
	}
	const { count, index } = parse(spec);
	const files = byWeight(patterns, cwd, weigh);
	const picked = deal(files, count)
		.filter((_, position) => position === index - 1)
		.flatMap((one) => one.files);
	if (!picked.length) {
		throw new Error(`Shard ${spec} has no files out of ${String(files.length)}`);
	}
	return picked;
};
