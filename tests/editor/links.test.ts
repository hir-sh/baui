import { GapCursor } from "@tiptap/pm/gapcursor";
import { expect, it } from "vitest";

import { linkAddress, pickWord, setLink, wordAt } from "@/shared/editor/links";

import { makeEditor } from "./editor";

it.each([
	["example.com/page", "https://example.com/page"],
	["  example.com  ", "https://example.com"],
	["me@example.com", "mailto:me@example.com"],
	["example.com/@me", "https://example.com/@me"],
	["me@home@work", "https://me@home@work"],
	["me@example.com now", "https://me@example.com now"],
	["HTTPS://example.com", "HTTPS://example.com"],
	["http://example.com", "http://example.com"],
	["mailto:me@example.com", "mailto:me@example.com"],
	["tel:+49123", "tel:+49123"],
	["sms:+49123", "sms:+49123"],
	["/orders", "/orders"],
	["#prices", "#prices"],
	["?page=2", "?page=2"],
	["./next", "./next"],
	["javascript:alert(1)", "https://javascript:alert(1)"],
	["see https://example.com", "https://see https://example.com"],
	["  ", ""],
])("takes %j as the address %j", (typed, address) => {
	expect(linkAddress(typed)).toBe(address);
});

it.each([
	["one two three", 5, [4, 7]],
	["one two three", 4, [4, 7]],
	["one two three", 7, [4, 7]],
	["one two three", 0, [0, 3]],
	["one two three", 13, [8, 13]],
	["one  two", 4, [4, 4]],
	["", 0, [0, 0]],
] as const)("finds the word of %j at %d", (text, place, word) => {
	expect(wordAt(text, place)).toEqual(word);
});

const range = (editor: ReturnType<typeof makeEditor>) => {
	const { from, to } = editor.state.selection;
	return editor.state.doc.textBetween(from, to);
};

it("picks the word around the caret, and leaves chosen words and links alone", () => {
	const editor = makeEditor('<p>First</p><p>A <b>large</b> lamp <a href="/x">with a shade</a></p>');
	editor.commands.setTextSelection(12);
	pickWord(editor);
	expect(range(editor)).toBe("large");
	editor.commands.setTextSelection({ from: 11, to: 13 });
	pickWord(editor);
	expect(range(editor)).toBe("ar");
	editor.commands.setTextSelection(25);
	pickWord(editor);
	expect(editor.state.selection.empty).toBe(true);
});

it("counts a line break within the text as a gap between words", () => {
	const editor = makeEditor("<p>One<br>two</p>");
	editor.commands.setTextSelection(6);
	pickWord(editor);
	expect(range(editor)).toBe("two");
});

it("picks nothing where the caret stands between two blocks", () => {
	const editor = makeEditor('<img src="/a.png"><p>One two</p>');
	const { state, view } = editor;
	view.dispatch(state.tr.setSelection(new GapCursor(state.doc.resolve(0))));
	pickWord(editor);
	expect(editor.state.selection).toBeInstanceOf(GapCursor);
});

it("links the chosen words, changes the whole link, and takes it off", () => {
	const editor = makeEditor("<p>Read the guide</p>");
	editor.commands.setTextSelection({ from: 10, to: 15 });
	setLink(editor, "example.com");
	expect(editor.getHTML()).toBe('<p>Read the <a href="https://example.com">guide</a></p>');
	editor.commands.setTextSelection(12);
	setLink(editor, "/guide");
	expect(editor.getHTML()).toBe('<p>Read the <a href="/guide">guide</a></p>');
	editor.commands.setTextSelection(12);
	setLink(editor, " ");
	expect(editor.getHTML()).toBe("<p>Read the guide</p>");
});

it("writes the address itself where no word is chosen", () => {
	const editor = makeEditor("<p>See</p>");
	editor.commands.setTextSelection(4);
	setLink(editor, " example.com ");
	expect(editor.getHTML()).toBe('<p>See<a href="https://example.com">example.com</a></p>');
});
