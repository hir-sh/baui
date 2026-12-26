import { act, createEvent, fireEvent, screen } from "@testing-library/react";
import { fakeBrowser } from "@tests/editor/editor";
import { showEditor as show } from "@tests/editor/show";
import { type Editor, Node } from "@tiptap/react";
import { expect, it, vi } from "vitest";

fakeBrowser();

const press = (name: string) => {
	fireEvent.click(screen.getByRole("button", { name }));
};

const select = (editor: Editor, from: number, to: number) => {
	act(() => {
		editor.commands.setTextSelection({ from, to });
	});
};

it("shows the text in the look of Prose, and tells its HTML after each change", () => {
	const { editor, onChange, text } = show("<h2>Title</h2><p>One</p>", {
		attributes: { "aria-describedby": "help", "aria-label": "Body" },
	});
	expect(text).toHaveClass("baui-prose", "baui-editor-text");
	expect(text).toHaveAttribute("aria-multiline", "true");
	expect(text).toHaveAttribute("aria-describedby", "help");
	expect(text.closest(".baui-editor")).toContainElement(screen.getByRole("toolbar"));
	expect(onChange).not.toHaveBeenCalled();
	act(() => {
		editor.commands.setContent('<p>Two</p><img src="/a.png">');
	});
	// The empty line that an editor keeps after a picture is no part of it.
	expect(onChange).toHaveBeenLastCalledWith('<p>Two</p><img src="/a.png" alt="">');
	act(() => {
		editor.commands.clearContent(true);
	});
	expect(onChange).toHaveBeenLastCalledWith("");
});

it("knows headings from the second level on, plain links and no underline", () => {
	const { editor } = show(
		'<h1>One</h1><h2>Two</h2><h3>Three</h3><h4>Four</h4><h5>Five</h5><p><u>Six</u> <a href="/x">x</a></p>',
	);
	expect(editor.getHTML()).toBe(
		'<p>One</p><h2>Two</h2><h3>Three</h3><h4>Four</h4><p>Five</p><p>Six <a href="/x">x</a></p>',
	);
	expect(document.querySelector("style[data-tiptap-style]")).toBeNull();
});

it("does not follow a link that people only want to edit", () => {
	const open = vi.spyOn(window, "open").mockReturnValue(null);
	show('<p><a href="/x">guide</a></p>');
	fireEvent.click(screen.getByText("guide"));
	expect(open).not.toHaveBeenCalled();
});

it("takes blocks of the app", () => {
	const product = Node.create({
		atom: true,
		group: "block",
		name: "product",
		parseHTML: () => [{ tag: "div[data-product]" }],
		renderHTML: () => ["div", { "data-product": "chair" }],
	});
	const { editor } = show('<div data-product="chair"></div><p>One</p>', { extensions: [product] });
	expect(editor.getHTML()).toBe('<div data-product="chair"></div><p>One</p>');
});

it("shows the HTML in place of the text, takes only what it knows, and goes back", () => {
	const { editor, onChange, text } = show("<p>One</p><p>Two</p>", {
		attributes: { "aria-describedby": "help", "aria-label": "Body" },
	});
	const page = text.closest(".baui-editor-page");
	expect(page).not.toHaveAttribute("hidden");
	select(editor, 1, 4);
	fireEvent.focus(text);
	expect(screen.getByRole("toolbar", { name: "selection" })).toBeInTheDocument();
	press("html");
	expect(page).toHaveAttribute("hidden");
	expect(screen.queryByRole("toolbar", { name: "selection" })).not.toBeInTheDocument();
	const source = screen.getByRole("textbox", { name: "html" });
	expect(source).toHaveValue("<p>One</p>\n\n<p>Two</p>");
	expect(source).toHaveAttribute("aria-describedby", "help");
	fireEvent.change(source, { target: { value: "<p>Three</p><script>x</script>" } });
	expect(source).toHaveValue("<p>Three</p><script>x</script>");
	expect(onChange).toHaveBeenLastCalledWith("<p>Three</p>");
	fireEvent.keyDown(source, { ctrlKey: true, key: "k" });
	expect(screen.queryByRole("textbox", { name: "address" })).not.toBeInTheDocument();
	press("html");
	expect(page).not.toHaveAttribute("hidden");
	expect(editor.getText()).toBe("Three");
	press("html");
	expect(screen.getByRole("textbox", { name: "html" })).toHaveValue("<p>Three</p>");
});

it.each([{ ctrlKey: true }, { metaKey: true }])("links the word at the caret with %j and K", (held) => {
	const { editor, text } = show("<p>One two</p>");
	select(editor, 6, 6);
	const plain = createEvent.keyDown(text, { key: "k" });
	fireEvent(text, plain);
	fireEvent.keyDown(text, { ...held, key: "l" });
	expect(plain.defaultPrevented).toBe(false);
	expect(screen.queryByRole("textbox", { name: "address" })).not.toBeInTheDocument();
	const keys = createEvent.keyDown(text, { ...held, key: "k" });
	fireEvent(text, keys);
	expect(keys.defaultPrevented).toBe(true);
	fireEvent.change(screen.getByRole("textbox", { name: "address" }), { target: { value: "/two" } });
	press("save");
	expect(editor.getHTML()).toBe('<p>One <a href="/two">two</a></p>');
	expect(screen.queryByRole("textbox", { name: "address" })).not.toBeInTheDocument();
});

const shown = (name: string) => screen.queryByRole("toolbar", { name }) !== null;

it("shows the tools at the words only while people are in the editor", () => {
	const { editor, text } = show("<p>One two</p>");
	select(editor, 1, 4);
	expect(shown("selection")).toBe(false);
	act(() => {
		text.focus();
	});
	expect(shown("selection")).toBe(true);
	act(() => {
		screen.getAllByRole("button", { name: "bold" })[0]?.focus();
	});
	expect(shown("selection")).toBe(true);
	act(() => {
		screen.getByRole("button", { name: "Elsewhere" }).focus();
	});
	expect(shown("selection")).toBe(false);
});

it.each(["pointerup", "pointercancel"])("waits with the tools until %s while people choose words", (end) => {
	const { editor, text } = show("<p>One two</p>");
	select(editor, 1, 4);
	act(() => {
		text.focus();
	});
	fireEvent.pointerDown(screen.getByText("One two"));
	expect(shown("selection")).toBe(false);
	fireEvent(window, new Event(end));
	expect(shown("selection")).toBe(true);
	fireEvent.pointerDown(screen.getByRole("toolbar", { name: "toolbar" }));
	expect(shown("selection")).toBe(true);
});

it("closes the field for an address once people go back into the text or elsewhere, but not with the window", () => {
	const { text } = show("<p>One two</p>");
	const link = screen.getByRole("button", { name: "link" });
	const field = () => screen.queryByRole("textbox", { name: "address" });
	fireEvent.click(link);
	expect(field()).toHaveFocus();
	// The window lost the focus, and the field in it did not.
	fireEvent.focusOut(screen.getByRole("textbox", { name: "address" }));
	expect(field()).toBeInTheDocument();
	act(() => {
		screen.getByRole("button", { name: "save" }).focus();
	});
	expect(field()).toBeInTheDocument();
	act(() => {
		text.focus();
	});
	expect(field()).not.toBeInTheDocument();
	fireEvent.click(link);
	act(() => {
		screen.getByRole("button", { name: "Elsewhere" }).focus();
	});
	expect(field()).not.toBeInTheDocument();
});

it("keeps an empty line between paragraphs, and drops those at the end", () => {
	const { editor, onChange } = show("<p>One</p>");
	act(() => {
		editor.commands.setContent("<p>One</p><p></p><p>Two</p><p></p><p></p>");
	});
	expect(onChange).toHaveBeenLastCalledWith("<p>One</p><p></p><p>Two</p>");
});
