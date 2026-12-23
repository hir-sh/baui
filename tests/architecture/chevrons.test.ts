import { Linter } from "eslint";
import stylelint from "stylelint";
import { describe, expect, it } from "vitest";

import chevrons, { drawsChevron, jsxChevrons } from "../../tools/architecture/chevrons.ts";

// Runs the rule on one CSS rule.
const drawn = async (body: string, enabled = true) => {
	const { results } = await stylelint.lint({
		code: `.baui-card::after {\n${body}\n}\n`,
		config: { plugins: [chevrons], rules: { "baui/no-drawn-chevron": enabled } },
	});
	return (results[0]?.warnings ?? []).map(({ text }) =>
		text.replace(/.*This rule draws (.*)\. \(baui\/no-drawn-chevron\)$/u, "$1"),
	);
};

const jsx = (code: string) =>
	new Linter({ configType: "flat" })
		.verify(
			code,
			{
				files: ["**/*.jsx"],
				languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
				plugins: { baui: { rules: { "no-drawn-chevron": jsxChevrons } } },
				rules: { "baui/no-drawn-chevron": "error" },
			},
			"Icon.jsx",
		)
		.map(({ message }) => message);

describe("drawsChevron", () => {
	it.each([
		"m6 9 6 6 6-6",
		"m15 18-6-6 6-6",
		"m9 18 6-6-6-6",
		"M6 9L12 15L18 9",
		"M6 9l6 6 6-6",
		"m9 6 6 6-6 6",
		"M.5 1 1.5 2 .5 3",
		"m6 9 6 6 6-6m",
		"m6 9 6 6 6-6 3",
		"m0 0 1.25 1.25 1.25-1.25",
		"M.25.5.75 1 1.25.5",
		"M6 9 12 15l6-6",
		"6 9 12 15 18 9",
		"m4 10 8 5 8-5",
		"m6 9 6 6 6-6z",
		"m6.3 9.1 5.7 5.7 5.7-5.7",
		"M9.2 6.1l5.7 5.7-5.7 5.7",
		"m6.1 9.2 5.7 5.7 5.7-5.7z",
		"M7 10l5 5 5-5Z ",
	])("finds a chevron in %s", (path) => {
		expect(drawsChevron(path)).toBe(true);
	});

	it.each([
		"m5 12 5 5 9-9",
		"m20 20-4.5-4.5",
		"m8 5 11 7-11 7z",
		"M8 5v14l11-7z",
		"M4 16 9 11 4 6 9 1Z",
		"M3 3h18",
		"m6 9 6 6 6-6 6 6",
		"m6 9 0 6 0-6",
		"m6 9 6 0 6 0",
		"m6 9 6 6 6 6",
		"m0 0 6 6-6 3",
		"m0 0 6 6 3-6",
		"m6.3 9.1 5.7 5.7 5.7-5.6",
		"m6 9 6 6",
		"",
	])("passes %s", (path) => {
		expect(drawsChevron(path)).toBe(false);
	});
});

describe("the stylelint rule", () => {
	it("names each way of drawing a chevron or triangle", async () => {
		const square = "inline-size: 8px;\nblock-size: 8px;";
		expect(await drawn(`${square}\nborder-right: 2px solid;\nborder-bottom: 2px solid;\nrotate: 45deg;`)).toEqual([
			"a turned border corner",
		]);
		expect(
			await drawn("aspect-ratio: 1;\nborder: solid;\nborder-width: 0 2px 2px 0;\ntransform: rotate(-135deg);"),
		).toEqual(["a turned border corner"]);
		expect(await drawn("aspect-ratio: 1;\nbackground: inherit;\nrotate: 225deg;")).toEqual(["a turned square"]);
		for (const points of ["0 0, 100% 50%, 0 100%", "0 0, 50% 50%, 100% 0, 100% 20%, 50% 70%, 0 20%"]) {
			expect(await drawn(`clip-path: polygon(${points});`)).toEqual(["a clip path with three or six points"]);
		}
		expect(await drawn("inline-size: 0;\nborder: 6px solid transparent;\nborder-block-start-color: red;")).toEqual([
			"a border triangle",
		]);
	});

	it.each(["0 2px 2px 0", "2px 2px 0 0", "0 0 0.125rem 0.125rem", "2px 0 0 2px"])(
		"finds two neighboring sides in %s",
		async (sides) => {
			const box = "width: 8px;\nheight: 8px;\nborder: solid;";
			expect(await drawn(`${box}\nborder-width: ${sides};\ntransform: rotate(45deg);`)).toEqual([
				"a turned border corner",
			]);
		},
	);

	it.each(["2px", "2px 0", "2px 0 2px 0", "0 2px 0 2px", "0 2px 2px", "0 2px 2px 2px", "2px 2px 2px 0"])(
		"passes other border widths, such as %s",
		async (sides) => {
			expect(await drawn(`aspect-ratio: 1;\nborder-width: ${sides};\nrotate: 45deg;`)).toEqual([]);
		},
	);

	it("reads only the rule's own declarations", async () => {
		expect(await drawn("inline-size: 0;\n& b { border: 6px solid transparent; }")).toEqual([]);
		expect(await drawn("border-radius: 4px;\nborder-inline: 2px solid;\naspect-ratio: 1;\nrotate: 45deg;")).toEqual(
			[],
		);
		expect(await drawn("background-color: red;\nrotate: 45deg;")).toEqual([]);
		expect(await drawn("inline-size: 10px;\nborder: 6px solid transparent;")).toEqual([]);
		expect(await drawn("inline-size: 0;\nbackground: transparent;")).toEqual([]);
		expect(
			await drawn(
				"aspect-ratio: 1;\nborder-left: 2px solid;\nborder-top: 2px solid transparent;\nrotate: 45deg;",
			),
		).toEqual([]);
	});
});

describe("the stylelint rule on borders drawn side by side", () => {
	it.each([
		"border-right: 0.125rem solid;\nborder-bottom: 0.125rem solid;",
		"border-left: 2px solid rgb(0 0 0);\nborder-top: 2px solid rgb(0 0 0);",
		"border-inline-end: 2px solid;\nborder-block-end: 2px solid;",
		"border-inline-start-width: 2px;\nborder-block-start-width: 2px;",
		"border: 2px solid transparent;\nborder-right-color: red;\nborder-bottom-color: red;",
	])("finds two neighboring sides in %s", async (sides) => {
		expect(await drawn(`aspect-ratio: 1;\n${sides}\nrotate: 45deg;`)).toEqual(["a turned border corner"]);
	});

	it.each([
		"border-left: 2px solid;\nborder-right: 2px solid;",
		"border-block-start: 2px solid;\nborder-block-end: 2px solid;",
		"border-top-left-radius: 4px;\nborder-top-right-radius: 4px;",
		"border-right-width: 2px;\nborder-right-style: solid;",
		"border-top: 2px solid;\nborder-right: 2px solid;\nborder-bottom: 2px solid;",
		"border-top: 2px solid;\nborder-right: 0px solid;",
	])("passes sides that draw no corner, such as %s", async (sides) => {
		expect(await drawn(`aspect-ratio: 1;\n${sides}\nrotate: 45deg;`)).toEqual([]);
	});
});

describe("the stylelint rule on images and characters", () => {
	it("names chevrons drawn with a character or an inline svg", async () => {
		expect(await drawn('content: "▾";')).toEqual(["a chevron glyph"]);
		expect(await drawn('content: "›" / "";')).toEqual(["a chevron glyph"]);
		expect(await drawn('content: "\\25BE";')).toEqual(["a chevron glyph"]);
		expect(await drawn('content: "\\00203a a";')).toEqual(["a chevron glyph"]);
		expect(
			await drawn(
				`mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");`,
			),
		).toEqual(["an inline svg chevron"]);
		expect(
			await drawn(`background: url("data:image/svg+xml,<svg><polyline points='6 9 12 15 18 9'/></svg>");`),
		).toEqual(["an inline svg chevron"]);
		expect(
			await drawn(`color: red;\nmask: url("data:image/svg+xml,%3Cpath d=%22m6 9 6 6 6-6%22/%3E");\nopacity: 1;`),
		).toEqual(["an inline svg chevron"]);
	});
});

describe("the stylelint rule's passes", () => {
	it("passes the shared chevron, check marks, arrows and plain shapes", async () => {
		expect(
			await drawn(
				`--baui-chevron: url("data:image/svg+xml,<svg><path d='m6 9 6 6 6-6'/></svg>");\nmask: var(--baui-chevron);\nrotate: 180deg;`,
			),
		).toEqual([]);
		expect(
			await drawn(
				"inline-size: 6px;\nblock-size: 12px;\nborder: solid;\nborder-width: 0 2px 2px 0;\nrotate: 45deg;",
			),
		).toEqual([]);
		expect(await drawn("aspect-ratio: 1;\nborder-right: 2px solid;\nrotate: 45deg;")).toEqual([]);
		expect(await drawn("aspect-ratio: 1;\nborder-right: 0;\nborder-bottom: none;\nrotate: 45deg;")).toEqual([]);
		expect(await drawn("aspect-ratio: 1;\nrotate: 45deg;")).toEqual([]);
		expect(await drawn("aspect-ratio: 1;\nbackground: red;\nrotate: 90deg;")).toEqual([]);
		expect(await drawn("inline-size: 8px;\nbackground: red;\nrotate: 45deg;")).toEqual([]);
		expect(await drawn("clip-path: polygon(0 0, 100% 0, 100% 100%, 0 100%);\nclip-path: inset(50%);")).toEqual([]);
		expect(await drawn("inline-size: 0;\nborder: 6px solid red;")).toEqual([]);
		expect(await drawn('content: " ↑" / "";')).toEqual([]);
		expect(await drawn('content: "\\2191 \\ffffff";')).toEqual([]);
		expect(await drawn("clip-path: polygon(50% 0, 100% 40%, 80% 100%, 20% 100%, 0 40%);")).toEqual([]);
		expect(
			await drawn(
				`mask: url("data:image/svg+xml,<svg><path d='m5 12 5 5 9-9'/></svg>");\ncolor: color-mix(in srgb, red 12%, transparent);`,
			),
		).toEqual([]);
	});

	it("can be turned off", async () => {
		expect(await drawn('content: "▾";', false)).toEqual([]);
	});
});

describe("the JSX rule", () => {
	it("names paths and polylines that draw a chevron", () => {
		expect(jsx('const a = <path d="m6 9 6 6 6-6" />;\nconst b = <polyline points="6 9 12 15 18 9" />;')).toEqual([
			"Draw chevrons and triangles only with Select's shared --baui-chevron mask.",
			"Draw chevrons and triangles only with Select's shared --baui-chevron mask.",
		]);
	});

	it("catches a path that reaches the svg through a function or a template", () => {
		expect(jsx('const a = chevron("m9 6 6 6-6 6");')).toHaveLength(1);
		expect(jsx("const a = <path d={`m6 9 6 6 6-6`} />;")).toHaveLength(1);
	});

	it("catches a character in text, a string or a template", () => {
		expect(jsx("const a = <span>▾</span>;")).toHaveLength(1);
		expect(jsx('const a = "Next ›";')).toHaveLength(1);
		expect(jsx("const a = `Next ▸`;")).toHaveLength(1);
	});

	it("reads bare numbers only as the points of a polyline", () => {
		expect(jsx('const a = "0 0 10 10 20 0";\nconst b = <svg viewBox="0 0 10 10 20 0" />;')).toEqual([]);
	});

	it("passes other paths and attributes", () => {
		expect(
			jsx(
				'const a = <path d="m5 12 5 5 9-9" />;\nconst b = <path d={shape} />;\nconst c = `m5 12 5 5 9-9`;\nconst d = <input disabled tabIndex={6} />;\nconst e = <b>Next →</b>;',
			),
		).toEqual([]);
	});
});
