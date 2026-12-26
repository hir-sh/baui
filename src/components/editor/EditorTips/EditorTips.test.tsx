import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import { afterEach, expect, it, vi } from "vitest";

import EditorTips from "./EditorTips";

fakeBrowser();

afterEach(() => {
	vi.unstubAllGlobals();
});

const show = (html: string, state: { active?: boolean; linking?: boolean } = {}) => {
	vi.stubGlobal("CSS", {});
	const editor = makeEditor(html);
	const events = { onLink: vi.fn(), onLinked: vi.fn() };
	const { unmount } = render(
		<EditorTips editor={editor} labels={labels} linking={false} active {...events} {...state} />,
	);
	return { ...events, editor, unmount };
};

// The editor takes the focus a frame later.
const backIn = async (editor: ReturnType<typeof makeEditor>) => {
	await vi.waitFor(() => {
		expect(editor.view.dom).toHaveFocus();
	});
};

const select = (editor: ReturnType<typeof makeEditor>, from: number, to: number) => {
	act(() => {
		editor.commands.setTextSelection({ from, to });
	});
};

it("shows a few tools while words are chosen", () => {
	const { editor, onLink } = show("<p>One two</p>");
	expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
	select(editor, 4, 5);
	expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
	select(editor, 1, 4);
	const bar = screen.getByRole("toolbar", { name: "selection" });
	expect(bar.closest("[popover]")).toHaveClass("baui-editor-tools");
	const names = within(bar).getAllByRole("button");
	expect(names.map((tool) => tool.getAttribute("aria-label"))).toEqual([
		"bold",
		"italic",
		"strike",
		"heading",
		"link",
	]);
	fireEvent.click(within(bar).getByRole("button", { name: "link" }));
	expect(onLink).toHaveBeenCalledOnce();
});

it("shows nothing while people are elsewhere", () => {
	const { editor } = show('<p>One</p><img src="/lamp.png">', { active: false });
	select(editor, 1, 4);
	expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
	act(() => {
		editor.commands.setNodeSelection(5);
	});
	expect(screen.queryByRole("textbox", { name: "description" })).not.toBeInTheDocument();
});

it("shows neither tools nor a description for another chosen block", () => {
	const { editor } = show("<p>One</p><hr><p>Two</p>");
	act(() => {
		editor.commands.setNodeSelection(5);
	});
	expect(editor.isActive("horizontalRule")).toBe(true);
	expect(screen.queryByRole("toolbar")).not.toBeInTheDocument();
	expect(screen.queryByRole("textbox", { name: "description" })).not.toBeInTheDocument();
});

const linking = (html: string, from: number, to: number) => {
	const shown = show(html);
	const { onLink, onLinked } = shown;
	select(shown.editor, from, to);
	shown.unmount();
	render(
		<EditorTips active={false} editor={shown.editor} labels={labels} linking onLink={onLink} onLinked={onLinked} />,
	);
	return { ...shown, field: screen.getByRole("textbox", { name: "address" }) };
};

it("asks for the address of a new link and links the words", () => {
	const { editor, field, onLinked } = linking("<p>One two</p>", 5, 8);
	expect(field).toHaveFocus();
	expect(field).toHaveValue("");
	expect(field).toHaveAttribute("placeholder", "addressHint");
	expect(field).toHaveAttribute("inputmode", "url");
	expect(screen.queryByRole("button", { name: "remove" })).not.toBeInTheDocument();
	fireEvent.change(field, { target: { value: "example.com" } });
	fireEvent.click(screen.getByRole("button", { name: "save" }));
	expect(editor.getHTML()).toBe('<p>One <a href="https://example.com">two</a></p>');
	expect(onLinked).toHaveBeenCalledOnce();
});

it("shows the address of a link, takes it off, or leaves it on Escape", async () => {
	const { editor, field, onLinked } = linking('<p>One <a href="/two">two</a></p>', 6, 6);
	expect(field).toHaveValue("/two");
	fireEvent.keyDown(field, { key: "Escape" });
	expect(onLinked).toHaveBeenCalledOnce();
	await backIn(editor);
	expect(editor.getHTML()).toContain("/two");
	fireEvent.click(screen.getByRole("button", { name: "remove" }));
	expect(editor.getHTML()).toBe("<p>One two</p>");
	expect(onLinked).toHaveBeenCalledTimes(2);
});

it("keeps the words marked while the address has the focus", () => {
	const marks = new Map<string, unknown>();
	const shown = show("<p>One two</p>");
	select(shown.editor, 5, 8);
	shown.unmount();
	vi.stubGlobal("CSS", { highlights: marks });
	vi.stubGlobal(
		"Highlight",
		class {
			words: string;
			constructor(range: Range) {
				this.words = range.toString();
			}
		},
	);
	const { unmount } = render(
		<EditorTips editor={shown.editor} labels={labels} active linking onLink={vi.fn()} onLinked={vi.fn()} />,
	);
	expect([...marks]).toEqual([["baui-editor-link", { words: "two" }]]);
	unmount();
	expect(marks.size).toBe(0);
});

it("asks what a chosen picture shows", async () => {
	const { editor } = show('<p>One</p><img src="/lamp.png" alt="A lamp"><img src="/chair.png">');
	const pick = (place: number) => {
		act(() => {
			editor.commands.setNodeSelection(place);
		});
		return screen.getByRole("textbox", { name: "description" });
	};
	expect(pick(5)).toHaveValue("A lamp");
	expect(pick(5)).toHaveAttribute("placeholder", "description");
	const field = pick(6);
	expect(field).toHaveValue("");
	expect(field).not.toHaveFocus();
	field.focus();
	fireEvent.keyDown(field, { key: "Escape" });
	await backIn(editor);
	fireEvent.change(field, { target: { value: "A chair" } });
	fireEvent.click(screen.getByRole("button", { name: "save" }));
	expect(editor.getHTML()).toContain('<img src="/chair.png" alt="A chair">');
	await backIn(editor);
	pick(5);
	fireEvent.click(screen.getByRole("button", { name: "remove" }));
	expect(editor.getHTML()).not.toContain("lamp");
	expect(editor.getHTML()).toContain("chair");
});

it("starts anew for the picture that takes the place of a removed one", () => {
	const { editor } = show(
		'<img src="/a.png" alt="First"><img src="/a.png" alt="First"><img src="/b.png" alt="Other">',
	);
	act(() => {
		editor.commands.setNodeSelection(0);
	});
	const field = () => screen.getByRole("textbox", { name: "description" });
	const remove = () => {
		fireEvent.change(field(), { target: { value: "Half a sen" } });
		fireEvent.click(screen.getByRole("button", { name: "remove" }));
		act(() => {
			editor.commands.setNodeSelection(0);
		});
	};
	remove();
	expect(field()).toHaveValue("First");
	remove();
	expect(field()).toHaveValue("Other");
	fireEvent.click(screen.getByRole("button", { name: "save" }));
	expect(editor.getHTML()).toContain('<img src="/b.png" alt="Other">');
});

it("follows a picture that changes under the field, as when people undo", () => {
	const { editor } = show('<img src="/a.png" alt="Old">');
	const field = () => screen.getByRole("textbox", { name: "description" });
	const change = (attributes: object) => {
		act(() => {
			editor.chain().setNodeSelection(0).updateAttributes("image", attributes).setNodeSelection(0).run();
		});
	};
	change({ alt: "New" });
	expect(field()).toHaveValue("New");
	fireEvent.change(field(), { target: { value: "Half a sen" } });
	change({ src: "/b.png" });
	expect(field()).toHaveValue("New");
});
