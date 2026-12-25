const tagStart = (name) => new RegExp(`<${name}(?=[\\s/>]|$)`, "u");

// An element ends at its closing tag or "/>" on a line of its own indentation, or on its first line when it closes there.
const closes = (line, name, indent, first) =>
	line === `${indent}</${name}>` ||
	line === `${indent}/>` ||
	(first && (line.includes(`</${name}>`) || new RegExp(`<${name}[\\s/][^<]*?/>`, "u").test(line)));

// Cut the first element called `name` out of formatted JSX, using its indentation to find the end.
const cut = (source, name, limit = 24) => {
	const lines = source.split("\n");
	const start = lines.findIndex((line) => tagStart(name).test(line));
	if (start < 0) {
		return undefined;
	}
	const indent = /^\s*/u.exec(lines[start])[0];
	let end = start;
	while (end < lines.length - 1 && !closes(lines[end], name, indent, end === start)) {
		end += 1;
	}
	const block = lines.slice(start, end + 1).map((line) => line.slice(indent.length));
	if (block.length <= limit) {
		return block.join("\n");
	}
	return [...block.slice(0, limit - 4), "\t…", ...block.slice(-3)].join("\n");
};

const shortest = (sources, name) =>
	sources
		.map((source) => ({ from: source.name, code: cut(source.source, name) }))
		.filter(({ code }) => code !== undefined)
		.sort((a, b) => a.code.length - b.code.length)[0];

// A constant of a formatted file with the comment above it. It ends with a semicolon, on its first line or at the margin.
const constant = /(?:^\/\/.*\n)*^(?:export )?const (\w+)(?:.*;$|[^]*?\n\S.*;$)/gmu;

const constants = (source) =>
	[...source.matchAll(constant)].map(([text, name]) => ({ name, text: text.replace(/^export /mu, "") }));

const uses = (text, name) => new RegExp(`(?<![\\w".])${name}(?![\\w"])`, "u").test(text);

// What an example needs from its file, in the order of the file: its data, and the data of that data.
const withData = (all, wanted) => {
	const needed = new Set([wanted]);
	for (const item of [...all].reverse()) {
		if ([...needed].some((other) => uses(other.text, item.name))) {
			needed.add(item);
		}
	}
	return all.filter((item) => needed.has(item)).map(({ text }) => text);
};

// `NameExample` shows Name with its data and its state. Parts such as MenuItem are cut out of the example of the whole.
export const findExample = (name, recipes, examples) => {
	for (const { source } of examples) {
		const all = constants(source);
		const own = all.find((item) => item.name === `${name}Example`);
		if (own !== undefined) {
			return { code: withData(all, own).join("\n\n") };
		}
	}
	return shortest(recipes, name) ?? { code: shortest(examples, name)?.code };
};
