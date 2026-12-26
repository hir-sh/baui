// @vitest-environment node
import { globSync, readFileSync } from "node:fs";

import ts from "typescript";
import { expect, it } from "vitest";

import { readElements } from "../../tools/catalog/check/jsx.js";

const parsed = (path: string, source: string) => {
	const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
	const found: string[] = [];
	const visit = (node: ts.Node) => {
		if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
			const props = node.attributes.properties.filter((prop) => ts.isJsxAttribute(prop));
			found.push(
				[node.getStart(), node.tagName.getText(), ...props.map((prop) => prop.name.getText())].join(" "),
			);
		} else if (ts.isJsxOpeningFragment(node)) {
			found.push(`${String(node.getStart())} `);
		}
		ts.forEachChild(node, visit);
	};
	visit(file);
	return found;
};

const read = (source: string) =>
	readElements(source).map(({ name, props, start }) => [start, name, ...props.keys()].join(" "));

// Each group is a test of its own, because reading all files twice takes longer than one test may on a busy computer.
const paths = globSync(["kit/**/*.tsx", "stories/**/*.tsx", "tests/**/*.tsx", "src/components/**/*.tsx"]);
const groups = Object.groupBy(paths, (path) =>
	path
		.split("/")
		.slice(0, 3)
		.join("/")
		.replace(/\/[^/]*\.tsx$/u, ""),
);

it.each(Object.entries(groups))("finds the same elements and props as TypeScript in %s", (_group, files = []) => {
	const different = files.filter((path) => {
		const source = readFileSync(path, "utf8");
		return read(source).join("\n") !== parsed(path, source).join("\n");
	});
	expect(different).toEqual([]);
});

it("reads the files of this repository", () => {
	expect(paths.length).toBeGreaterThan(300);
});

it.each([
	["words with quotes and slashes", "const a = <p>Don't // stop `here` /* now */</p>;\nconst b = <i />;"],
	["code in a text", ["const a = <p>{open ? <b>{`x $", "{n < 2 ? '}' : <i />}`}</b> : null} <u /></p>;"].join("")],
	["comparisons", "const a = b <c && d> (e) ? <p /> : list[0] <f || g> 1;"],
	["generic functions", "const a = <T,>(b: T) => <p>{b}</p>;\nconst c = <T extends U>(d: T) => <i />;"],
	["type arguments", 'const a = <Select<Choice<string>> options={b} value="c"><i /></Select>;'],
	["types", "const a = useState<Button>(null);\ntype B = <T>(c: T) => void;\nconst d = <p />;"],
	["patterns", "const a = /<b>\\/[/\"'`]/u.test(c) ? <p /> : d / e / <i />;"],
	["comments between props", "const a = <p // one\n\tid=\"b\" /* two */ hidden {...c} title='d'\n/>;"],
	["elements in props", 'const a = <A b={<c d={<e />} />} f="g">{[<h key="i" />]}</A>;'],
	["names with dots and dashes", 'const a = <ui.Button aria-label="b"><my-part data-c={1} /></ui.Button>;'],
	["escaped quotes", "const a = 'it\\'s <b>'; const c = `\\`<d>`; const e = <p />; const f = '\\'<g h>\\'';"],
	["templates", ["const a = `: <b c`; const d = `$", "{<p />}`;"].join("")],
	["comparisons after a value", 'const a = f(b) <c || "d" <e || `f` <g || /h/ <i || j;'],
	["patterns without a flag", "const a = [/b/, <p />, /<c d/]; const e = <A b={/c/} d='e' />;"],
	["divisions of elements", "const a = <p /> / <i />;\nconst b = <p></p> / <i />;"],
	["comments at the start", "// <b c\nconst a = <p/* > */ id='d' />;"],
	["values over lines", "<A b=\"c\nd\" e='f\ng'><h /></A>;"],
	["values with a backslash", "<A b='c\\' d=\"e\\\"><f /></A>;"],
	[
		"constant type parameters",
		"const a = <const T,>(b: T) => <p>{b}</p>;\nconst c = <const T extends U>(d: T) => <i />;",
	],
	["spaces around values", 'const a = <p id = "b" c= {d} e ={f} />;'],
])("reads %s like TypeScript", (_name, source) => {
	expect(read(source)).toEqual(parsed("sample.tsx", source));
});

it.each([
	"async () => { await <p />; }",
	"switch (a) { case <p />: break; }",
	"export default <p />;",
	"do <p />; while (a);",
	"if (a) { b(); } else <p />;",
	"'a' in <p />;",
	"for (const a of <p />) { b(); }",
	"() => { return <p />; }",
	"typeof <p />;",
	"function* a() { yield <p />; }",
])("finds the element after a word: %s", (source) => {
	expect(read(source)).toEqual([`${String(source.indexOf("<p"))} p`]);
	expect(parsed("sample.tsx", source)).toEqual(read(source));
});

it("passes over what stands in a tag and is no prop", () => {
	expect(read("const a = <p ) b /> ;")).toEqual(["10 p b"]);
});

it.each(["const a = <p id", "const a = <p>one <b", "const a = <p>{`one", "const a = <p b={", "<A<b"])(
	"comes to an end when the file has none: %s",
	(source) => {
		expect(readElements(source).length).toBeLessThan(2);
	},
);

it("says where an element stands and what its props hold", () => {
	const source = `const Page = () => (
		<Panel tone="mint" actions={<Button />} {...rest(<Badge />)} open>
			<Heading level={ 1 } />
			{items.map((item) => <Row key={item} />)}
		</Panel>
	);`;
	const [panel, button, badge, heading, row] = readElements(source);
	expect(panel).toMatchObject({ parent: undefined, prop: undefined, literal: false, spread: true, coded: true });
	expect([...(panel?.props ?? [])]).toEqual([
		["tone", { text: "mint", code: false }],
		["actions", { text: "<Button />", code: true }],
		["open", { text: "true", code: true }],
	]);
	expect(button).toMatchObject({ parent: panel, prop: "actions", literal: false, spread: false });
	expect(badge).toMatchObject({ parent: panel, prop: "...", literal: false });
	expect(heading).toMatchObject({ parent: panel, prop: undefined, literal: true, coded: false });
	expect(heading?.props.get("level")).toEqual({ text: "1", code: true });
	expect(row).toMatchObject({ parent: panel, prop: undefined, literal: false });
});
