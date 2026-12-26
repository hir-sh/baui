// The parts of HTML: code blocks as they are, tags, and the text between them.
const parts = /(<pre[\s>][\s\S]*?<\/pre>|<\/?[a-z](?:"[^"]*"|[^">])*>)/iu;
const tagName = /^<(\/?)([a-z][\w-]*)/iu;
// How a tag shapes the lines. Words stay in one line with the tags around them, and boxes move their content in.
const shapes = [
	["line", "p h1 h2 h3 h4 h5 h6 dt dd td th figcaption summary"],
	[
		"box",
		"article aside blockquote details div dl figure footer header li nav ol section table tbody tfoot thead tr ul",
	],
	["single", "hr img pre"],
] as const;
const steps = { box: ["open", "close"], line: ["start", "end"], single: ["single", "single"] } as const;

const stepOf = (part: string, writing: boolean) => {
	const [, slash, tag = ""] = tagName.exec(part) ?? [];
	const shape = shapes.find(([, tags]) => tags.split(" ").includes(tag.toLowerCase()))?.[0];
	// A picture between words belongs to their line.
	if (shape === undefined || (writing && shape === "single")) {
		return "text";
	}
	return steps[shape][slash === "/" ? 1 : 0];
};

interface Row {
	text: string;
	depth: number;
	/** The end of a box, which stands right below what it holds. */
	closes?: boolean;
}

// A box around nothing, and a point of a list with a single paragraph, read best in one line.
const joins = (text: string, inner: readonly Row[]) =>
	inner.length === 0 || (inner.length === 1 && /^<li\b/iu.test(text));

// Puts the end of a box below its rows, or behind them.
const close = (rows: Row[], from: number | undefined, end: string, depth: number) => {
	const [first, ...inner] = rows.slice(from ?? rows.length);
	if (first && joins(first.text, inner)) {
		rows.splice(-1 - inner.length);
		rows.push({ depth, text: [first, ...inner].map(({ text }) => text).join("") + end });
	} else {
		rows.push({ closes: true, depth, text: end });
	}
};

/** Sets HTML out for people to read: a line for each block, and what belongs to a list or a quote moved in. */
export const formatHtml = (html: string) => {
	const rows: Row[] = [];
	// The rows of the boxes that are still open.
	const boxes: number[] = [];
	let line = "";
	const add = (text: string) => {
		rows.push({ depth: boxes.length, text });
		line = "";
	};
	const flush = () => {
		if (line.trim() !== "") {
			add(line.trim());
		}
	};
	const lay = {
		open: (part: string) => {
			flush();
			add(part);
			boxes.push(rows.length - 1);
		},
		close: (part: string) => {
			flush();
			close(rows, boxes.pop(), part, boxes.length);
		},
		start: (part: string) => {
			flush();
			line = part;
		},
		end: (part: string) => {
			add(line + part);
		},
		single: add,
		text: (part: string) => {
			line += part;
		},
	};
	for (const part of html.split(parts)) {
		lay[stepOf(part, line.trim() !== "")](part);
	}
	flush();
	// Air between the blocks of the text.
	const gap = ({ closes, depth }: Row, place: number) => {
		if (place === 0) {
			return "";
		}
		return depth === 0 && closes !== true ? "\n\n" : "\n";
	};
	return rows.map((row, place) => gap(row, place) + "  ".repeat(row.depth) + row.text).join("");
};

const tags = /(<\/?[a-z](?:"[^"]*"|[^">])*>)/iu;
const pieces = /(^<\/?[a-z][\w-]*|\/?>$|"[^"]*"|[\w:-]+(?==))/iu;

const paint = (text: string) => {
	if (/^<|>$/u.test(text)) {
		return "tag";
	}
	return text.startsWith('"') ? "value" : "name";
};

/** Splits HTML into what the source view colors. Together the pieces are the same text again. */
export const htmlPieces = (html: string) =>
	html.split(tags).flatMap((text, place) =>
		place % 2 === 0
			? [{ text, tone: undefined }]
			: text.split(pieces).map((piece, inner) => ({
					text: piece,
					tone: inner % 2 === 0 ? undefined : paint(piece),
				})),
	);
