// @vitest-environment node
import { expect, it } from "vitest";

import { formatHtml, htmlPieces } from "@/shared/editor/html";

const lines = (...rows: string[]) => rows.join("\n");

it.each([
	["", ""],
	["<p>One</p>", "<p>One</p>"],
	["<p>One</p><p>Two</p>", lines("<p>One</p>", "", "<p>Two</p>")],
	["<P>One</P><H1>Two</H1>", lines("<P>One</P>", "", "<H1>Two</H1>")],
	["<p>A <strong>bold</strong> word<br>and more</p>", "<p>A <strong>bold</strong> word<br>and more</p>"],
	["<h2>Title</h2>\n  <p>Text</p>\n", lines("<h2>Title</h2>", "", "<p>Text</p>")],
	["  Loose words  <p>Text</p> more ", lines("Loose words", "", "<p>Text</p>", "", "more")],
	["<p>Open<h2>Next</h2>", lines("<p>Open", "", "<h2>Next</h2>")],
])("sets %s out in lines", (html, expected) => {
	expect(formatHtml(html)).toBe(expected);
});

it("moves what belongs to a list or a quote in, and keeps a point of one paragraph in one line", () => {
	expect(
		formatHtml(
			'<ul><li><p>One</p></li><li><p>Two</p><ol start="3"><li>Deep</li></ol></li></ul><blockquote><p>Said</p></blockquote>',
		),
	).toBe(
		lines(
			"<ul>",
			"  <li><p>One</p></li>",
			"  <li>",
			"    <p>Two</p>",
			'    <ol start="3">',
			"      <li>Deep</li>",
			"    </ol>",
			"  </li>",
			"</ul>",
			"",
			"<blockquote>",
			"  <p>Said</p>",
			"</blockquote>",
		),
	);
});

it("gives tables, pictures and lines of their own a row", () => {
	expect(formatHtml('<table><tbody><tr><th>A</th><td>B</td></tr></tbody></table><img src="a.png"><hr><hr>')).toBe(
		lines(
			"<table>",
			"  <tbody>",
			"    <tr>",
			"      <th>A</th>",
			"      <td>B</td>",
			"    </tr>",
			"  </tbody>",
			"</table>",
			"",
			'<img src="a.png">',
			"",
			"<hr>",
			"",
			"<hr>",
		),
	);
});

it("leaves a picture between words in their line", () => {
	const html = '<p>See <img src="a.png"> here</p>';
	expect(formatHtml(html)).toBe(html);
});

it("keeps every space and line of code", () => {
	const code = "<pre><code>if (a) {\n    <b>go</b>()\n\n}</code></pre>";
	expect(formatHtml(`<p>Before</p>${code}<p>After</p>`)).toBe(lines("<p>Before</p>", "", code, "", "<p>After</p>"));
	expect(formatHtml('<pre class="x">\n<p>a</p>\n</pre>')).toBe('<pre class="x">\n<p>a</p>\n</pre>');
});

it("writes an empty box in one line, also with a value that holds a bracket", () => {
	expect(formatHtml('<div data-product="a>b"></div><div></div>')).toBe(
		lines('<div data-product="a>b"></div>', "", "<div></div>"),
	);
	expect(formatHtml("<my-card>Text</my-card>")).toBe("<my-card>Text</my-card>");
});

it("keeps the end of a box of several rows below them", () => {
	expect(formatHtml("<div><p>One</p></div>")).toBe(lines("<div>", "  <p>One</p>", "</div>"));
});

it("stays calm with a closing tag too many", () => {
	expect(formatHtml("</div><p>One</p>")).toBe(lines("</div>", "", "<p>One</p>"));
});

const tones = (html: string) =>
	htmlPieces(html)
		.filter(({ tone }) => tone !== undefined)
		.map(({ text, tone }) => `${String(tone)} ${text}`);

it("colors tags, names and values, and leaves the words alone", () => {
	expect(tones('<a href="/x=1" data-id="2">a="b" &lt; c</a>')).toEqual([
		"tag <a",
		"name href",
		'value "/x=1"',
		"name data-id",
		'value "2"',
		"tag >",
		"tag </a",
		"tag >",
	]);
	expect(tones("<br/>")).toEqual(["tag <br", "tag />"]);
	expect(tones("<H2>1 < 2</H2>")).toEqual(["tag <H2", "tag >", "tag </H2", "tag >"]);
	expect(htmlPieces("only words")).toEqual([{ text: "only words", tone: undefined }]);
});

it.each(['<p class="a">One <b>two</b>\n three</p>', "a < b > c", '<img alt="a>b" hidden>', ""])(
	"loses nothing of %s",
	(html) => {
		expect(
			htmlPieces(html)
				.map(({ text }) => text)
				.join(""),
		).toBe(html);
	},
);
