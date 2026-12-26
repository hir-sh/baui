import { createEvent, fireEvent, screen } from "@testing-library/react";
import type { Editor } from "@tiptap/react";
import { expect, it, vi } from "vitest";

import { fakeBrowser, transfer } from "./editor";
import { showEditor as show } from "./show";

fakeBrowser();

const lamp = new File(["x"], "lamp.png", { type: "image/png" });
const store = () => Promise.resolve("/lamp.png");

it("takes pictures from the menu", async () => {
	const { editor } = show("<p>One</p>", { onPicture: store });
	fireEvent.change(screen.getByLabelText("picture"), { target: { files: [lamp] } });
	await vi.waitFor(() => {
		expect(editor.getHTML()).toContain('<img src="/lamp.png" alt="">');
	});
});

const paste = (text: HTMLElement, files: File[], words = "") => {
	const getData = (type: string) => (type === "text/plain" ? words : "");
	const event = createEvent.paste(text, { clipboardData: { files, getData, types: [] } });
	fireEvent(text, event);
	return event.defaultPrevented;
};

it("takes a pasted picture only if the app can store it", async () => {
	const { editor, text } = show("<p>One</p>", { onPicture: store });
	expect(paste(text, [])).toBe(false);
	expect(paste(text, [lamp])).toBe(true);
	await vi.waitFor(() => {
		expect(editor.getHTML()).toContain("lamp.png");
	});
});

it("takes the words of what comes with a picture of itself, such as cells of a spreadsheet", () => {
	const onPicture = vi.fn(store);
	const { editor, text } = show("<p>One</p>", { onPicture });
	paste(text, [lamp], "Lamp 840");
	expect(onPicture).not.toHaveBeenCalled();
	expect(editor.getText()).toContain("Lamp 840");
});

it("takes a picture that comes with its own name as text", async () => {
	const { editor, text } = show("<p>One</p>", { onPicture: store });
	expect(paste(text, [lamp], "lamp.png")).toBe(true);
	await vi.waitFor(() => {
		expect(editor.getHTML()).toContain('<img src="/lamp.png" alt="">');
	});
	expect(editor.getText()).not.toContain("lamp.png");
});

it("shows a picture in the HTML when it arrives while that is open", async () => {
	const { editor } = show("<p>One</p>", { onPicture: store });
	fireEvent.change(screen.getByLabelText("picture"), { target: { files: [lamp] } });
	fireEvent.click(screen.getByRole("button", { name: "html" }));
	const source = screen.getByRole("textbox", { name: "html" });
	expect(source).toHaveValue("<p>One</p>");
	await vi.waitFor(() => {
		expect(source).toHaveValue('<img src="/lamp.png" alt="">\n\n<p>One</p>');
	});
	fireEvent.change(source, { target: { value: '<p>Two</p><img src="/lamp.png" alt="">' } });
	expect(editor.getHTML()).toContain("lamp.png");
});

it("leaves a pasted picture alone without a place to store it", () => {
	const { text } = show("<p>One</p>");
	expect(paste(text, [lamp])).toBe(false);
});

const drop = (editor: Editor, files: File[], place: number | undefined, moved = false) => {
	const find = vi
		.spyOn(editor.view, "posAtCoords")
		.mockReturnValue(place === undefined ? null : { affinity: 0, inside: -1, pos: place });
	const drag: DragEvent = Object.assign(new MouseEvent("drop", { clientX: 40, clientY: 50 }), {
		dataTransfer: transfer(files),
	});
	const handled = editor.view.someProp("handleDrop", (handle) =>
		handle(editor.view, drag, editor.state.doc.slice(0, 0), moved),
	);
	return { find, handled: handled === true };
};

it("puts a dropped picture where it fell, and lets the editor move its own blocks", async () => {
	const { editor } = show("<p>One</p><p>Two</p>", { onPicture: store });
	expect(drop(editor, [lamp], 5, true).handled).toBe(false);
	expect(drop(editor, [], 5).handled).toBe(false);
	const { find, handled } = drop(editor, [lamp], 5);
	expect(handled).toBe(true);
	expect(find).toHaveBeenLastCalledWith({ left: 40, top: 50 });
	await vi.waitFor(() => {
		expect(editor.getHTML()).toBe('<p>One</p><img src="/lamp.png" alt=""><p>Two</p>');
	});
	editor.commands.setTextSelection(1);
	expect(drop(editor, [lamp], undefined).handled).toBe(true);
});
