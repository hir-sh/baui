import { expect, it, vi } from "vitest";

import { hasWords, insertPictures, picturesIn } from "@/shared/editor/pictures";

import { fakeBrowser, makeEditor, transfer } from "./editor";

fakeBrowser();

const file = (name: string, type = "image/png") => new File(["x"], name, { type });
const store = (picked: File) => Promise.resolve(`/${picked.name}`);

it("keeps a picture as plain HTML with its size and title", () => {
	const html = '<img src="/a.png" title="Lamp" width="40" height="30" alt="A lamp"><p>One</p>';
	expect(makeEditor(html).getHTML()).toBe(html);
	expect(makeEditor('<img src="/a.png"><p>One</p>').getHTML()).toBe('<img src="/a.png" alt=""><p>One</p>');
	expect(makeEditor("<img><p>One</p>").getHTML()).toBe("<p>One</p>");
});

it("finds the pictures among what comes in", () => {
	const files = [
		file("a.png"),
		file("b.pdf", "application/pdf"),
		file("c.webp", "image/webp"),
		file("d", "my/image/x"),
	];
	expect(picturesIn(transfer(files)).map(({ name }) => name)).toEqual(["a.png", "c.webp"]);
	expect(picturesIn(null)).toEqual([]);
});

it.each([
	["", false],
	["a.png", false],
	["a.png\r\nb.pdf\n", false],
	["Lamp 840", true],
	["a.png\nLamp", true],
])("tells words from the names of copied files: %j", (words, expected) => {
	const data = Object.assign(transfer([file("a.png"), file("b.pdf", "application/pdf")]), {
		getData: (type: string) => (type === "text/plain" ? words : "<b>x</b>"),
	});
	expect(hasWords(data)).toBe(expected);
	expect(hasWords(null)).toBe(false);
});

it("puts pictures one below the other and chooses the last one", async () => {
	const editor = makeEditor("<p>One</p><p>Two</p>");
	editor.commands.setTextSelection(4);
	await insertPictures(editor, [file("a.png"), file("b.png")], store);
	expect(editor.getHTML()).toBe('<p>One</p><img src="/a.png" alt=""><img src="/b.png" alt=""><p>Two</p>');
	expect(editor.getAttributes("image")).toMatchObject({ src: "/b.png" });
	await vi.waitFor(() => {
		expect(editor.view.dom).toHaveFocus();
	});
});

it("chooses a picture that parts a paragraph, also when the text has the same one already", async () => {
	const editor = makeEditor('<img src="/a.png" alt="First"><p>One</p><img src="/a.png" alt="Last">');
	editor.commands.setTextSelection(4);
	await insertPictures(editor, [file("a.png")], store);
	expect(editor.getHTML()).toContain(
		'<img src="/a.png" alt="First"><p>On</p><img src="/a.png" alt=""><p>e</p><img src="/a.png" alt="Last">',
	);
	expect(editor.getAttributes("image")).toMatchObject({ alt: "", src: "/a.png" });
	expect(editor.state.selection.$from.nodeAfter?.type.spec.draggable).toBe(true);
	const empty = makeEditor("<p>One</p><p></p>");
	empty.commands.setTextSelection(6);
	await insertPictures(empty, [file("a.png")], store);
	expect(empty.getHTML()).toContain('<p>One</p><img src="/a.png" alt="">');
	expect(empty.getAttributes("image")).toMatchObject({ src: "/a.png" });
});

it("puts a dropped picture where it fell, or at the end if the text is shorter by now", async () => {
	const editor = makeEditor("<p>One</p><p>Two</p>");
	await insertPictures(editor, [file("a.png")], store, 0);
	expect(editor.getHTML()).toBe('<img src="/a.png" alt=""><p>One</p><p>Two</p>');
	await insertPictures(editor, [file("b.png")], store, 999);
	expect(editor.getHTML()).toMatch(/Two<\/p><img src="\/b.png" alt="">/u);
});

it("keeps the order of pictures that fall together, also when people click elsewhere meanwhile", async () => {
	const editor = makeEditor("<p>One</p><p>Two</p>");
	const upload = vi.fn((picked: File) => {
		editor.commands.setTextSelection(editor.state.doc.content.size - 1);
		return store(picked);
	});
	await insertPictures(editor, [file("a.png"), file("b.png"), file("c.png")], upload, 0);
	const pictures = ["a", "b", "c"].map((name) => `<img src="/${name}.png" alt="">`).join("");
	expect(editor.getHTML()).toBe(`${pictures}<p>One</p><p>Two</p>`);
	expect(editor.getAttributes("image")).toMatchObject({ src: "/c.png" });
});

it("tells a new picture from the same one right before it", async () => {
	const editor = makeEditor("<p>One</p>");
	await insertPictures(editor, [file("a.png"), file("a.png")], store, 0);
	expect(editor.state.selection.from).toBe(1);
	editor.commands.setContent("<p>One</p>");
	await insertPictures(editor, [file("a.png"), file("a.png"), file("c.png")], store, 0);
	const pictures = ["a", "a", "c"].map((name) => `<img src="/${name}.png" alt="">`).join("");
	expect(editor.getHTML()).toBe(`${pictures}<p>One</p>`);
	expect(editor.getAttributes("image")).toMatchObject({ src: "/c.png" });
});

it("keeps the place of a drop while people write before it, and lets go of the editor afterwards", async () => {
	const editor = makeEditor("<p>One</p><p>Two</p>");
	const off = vi.spyOn(editor, "off");
	const upload = vi.fn((picked: File) => {
		editor.commands.insertContentAt(1, "Twenty-");
		return store(picked);
	});
	await insertPictures(editor, [file("a.png")], upload, 5);
	expect(editor.getHTML()).toBe('<p>Twenty-One</p><img src="/a.png" alt=""><p>Two</p>');
	const failing = insertPictures(editor, [file("b.png")], () => Promise.reject(new Error("Offline")), 0);
	await expect(failing).rejects.toThrow("Offline");
	expect(off.mock.calls.filter(([name]) => name === "transaction")).toHaveLength(2);
});

it("goes on with the next picture when one could not be stored", async () => {
	const editor = makeEditor("<p>One</p>");
	const upload = vi.fn(({ name }: File) => Promise.resolve(name === "a.png" ? undefined : `/${name}`));
	await insertPictures(editor, [file("a.png"), file("b.png")], upload);
	expect(editor.getHTML()).toContain('<img src="/b.png" alt="">');
	expect(editor.getHTML()).not.toContain("a.png");
});

it("leaves an editor alone that is gone by the time a picture is stored", async () => {
	const editor = makeEditor("<p>One</p>");
	const chain = vi.spyOn(editor, "chain");
	const upload = vi.fn(store);
	const stored = insertPictures(editor, [file("a.png"), file("b.png")], upload);
	editor.destroy();
	await stored;
	expect(chain).not.toHaveBeenCalled();
	expect(upload).toHaveBeenCalledOnce();
});
