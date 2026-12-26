// Reads the elements of a formatted or unformatted JSX file. The package has no parser to rely on: an app may use
// any version of TypeScript, or none. tests/agents/jsx.test.ts compares the result with TypeScript's own.

// After these words a value begins, so "<" opens an element and "/" a regular expression.
const beforeValue = new Set(["await", "case", "default", "do", "else", "in", "of", "return", "typeof", "yield"]);

class Reader {
	at = 0;
	elements = [];
	skipped = /(?:\s+|\/\/[^\n]*|\/\*[^]*?\*\/)+/uy;
	quoted = /"(?:[^"\\\n]|\\[^])*"|'(?:[^'\\\n]|\\[^])*'/uy;
	// The value of a prop goes on over lines, and a backslash in it is an ordinary character.
	quotedProp = /"[^"]*"|'[^']*'/uy;
	pattern = /\/(?:[^/\\[\n]|\\.|\[(?:[^\]\\\n]|\\.)*\])+\/[a-z]*/uy;
	word = /[\w$]+/uy;
	tag = /[A-Za-z][\w.-]*/uy;
	attributeName = /[A-Za-z_][\w:.-]*/uy;
	opened = /<(?:>|([A-Za-z][\w.-]*)(>?))/uy;
	generic = /<(?:const\s+)?\w+(?:,|\s+extends\b)/uy;

	constructor(source) {
		this.source = source;
	}

	see(expression) {
		expression.lastIndex = this.at;
		return expression.exec(this.source) ?? [];
	}

	take(expression) {
		const [text] = this.see(expression);
		this.at += text?.length ?? 0;
		return text;
	}

	skip() {
		this.take(this.skipped);
	}

	get next() {
		return this.source[this.at];
	}

	get done() {
		return this.at >= this.source.length;
	}

	// A generic function such as <T,>(value: T) looks like an element, but nothing closes it.
	opensElement() {
		if (this.see(this.generic).length > 0) {
			return false;
		}
		const [text, name, end] = this.see(this.opened);
		return text !== undefined && (!end || this.source.includes(`</${name}`, this.at));
	}

	template() {
		this.at += 1;
		while (!this.done && this.next !== "`") {
			if (this.source.startsWith("${", this.at)) {
				this.at += 2;
				this.code({});
			} else {
				this.at += this.next === "\\" ? 2 : 1;
			}
		}
		this.at += 1;
	}

	// A text in quotes, a template or a word. Returns whether it is a value, or nothing when none of them stands here.
	text() {
		if (this.take(this.quoted) !== undefined) {
			return true;
		}
		if (this.next === "`") {
			this.template();
			return true;
		}
		const name = this.take(this.word);
		return name === undefined ? undefined : !beforeValue.has(name);
	}

	// An element or a regular expression, which only stand where a value begins.
	opening(place) {
		if (this.next === "<" && this.opensElement()) {
			this.element({ ...place, literal: false });
			return true;
		}
		return this.take(this.pattern) !== undefined;
	}

	// One piece of code. Returns whether a value ends here, so "<" and "/" after it are operators.
	piece(place, value) {
		const known = this.text();
		if (known !== undefined) {
			return known;
		}
		if (!value && this.opening(place)) {
			return true;
		}
		const character = this.next;
		this.at += 1;
		if (character === "{") {
			this.code(place);
		}
		return character === ")" || character === "]";
	}

	// Code up to the brace that closes it, or to the end of the file.
	code(place) {
		let value = false;
		this.skip();
		while (!this.done && this.next !== "}") {
			value = this.piece(place, value);
			this.skip();
		}
		this.at += 1;
	}

	// The type arguments of an element, such as <DataGrid<Order> rows={orders} />.
	typeArguments() {
		let depth = 0;
		do {
			depth += { "<": 1, ">": -1 }[this.next] ?? 0;
			this.at += 1;
		} while (depth > 0 && !this.done);
	}

	attribute(parent) {
		if (this.next === "{") {
			parent.spread = true;
			this.at += 1;
			this.code({ parent, prop: "..." });
			return;
		}
		const name = this.take(this.attributeName);
		if (name === undefined) {
			this.at += 1;
			return;
		}
		this.skip();
		if (this.next !== "=") {
			parent.props.set(name, { text: "true", code: true });
			return;
		}
		this.at += 1;
		this.skip();
		const text = this.take(this.quotedProp);
		if (text !== undefined) {
			parent.props.set(name, { text: text.slice(1, -1), code: false });
			return;
		}
		this.at += 1;
		const start = this.at;
		this.code({ parent, prop: name });
		parent.props.set(name, { text: this.source.slice(start, this.at - 1).trim(), code: true });
	}

	children(parent) {
		while (!this.done && !this.source.startsWith("</", this.at)) {
			if (this.next === "<") {
				this.element({ parent, literal: true });
				parent.words.push("");
			} else if (this.next === "{") {
				this.at += 1;
				this.skip();
				// A comment alone draws nothing.
				parent.coded ||= this.next !== "}";
				this.code({ parent });
				parent.words.push("");
			} else {
				parent.words[parent.words.length - 1] += this.next;
				this.at += 1;
			}
		}
		this.end();
	}

	props(element) {
		this.skip();
		while (!this.done && this.next !== ">" && this.next !== "/") {
			this.attribute(element);
			this.skip();
		}
	}

	element({ literal, parent, prop }) {
		const start = this.at;
		this.at += 1;
		const name = this.take(this.tag) ?? "";
		const element = {
			name,
			start,
			parent,
			prop,
			literal,
			spread: false,
			coded: false,
			props: new Map(),
			words: [""],
		};
		this.elements.push(element);
		if (this.next === "<") {
			this.typeArguments();
		}
		this.props(element);
		const closed = this.next === "/";
		this.end();
		if (!closed) {
			this.children(element);
		}
	}

	// Behind the next ">", or at the end of a file that nobody has finished yet.
	end() {
		this.at = this.source.indexOf(">", this.at) + 1 || this.source.length;
	}
}

// Every element in the order it opens: its name and place, its props, and the element around it. `prop` names the
// prop of that element it stands in, and `literal` says that it is a direct child and not the result of code. `coded`
// says that code stands between its tags, which may draw anything. `words`
// holds the text between its tags, in pieces where an element or code stands between them.
export const readElements = (source) => {
	const reader = new Reader(source);
	while (!reader.done) {
		reader.code({});
	}
	return reader.elements;
};
