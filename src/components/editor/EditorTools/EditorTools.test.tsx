import { act, fireEvent, render, screen } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import { expect, it, vi } from "vitest";

import { blocks, history, marks, title } from "@/shared/editor/tools";

import EditorTools from "./EditorTools";

fakeBrowser();

const press = (name: string) => {
	fireEvent.click(screen.getByRole("button", { name }));
};

it.each([
	["bold", "<p><strong>Lamp</strong></p>"],
	["italic", "<p><em>Lamp</em></p>"],
	["strike", "<p><s>Lamp</s></p>"],
	["heading", "<h2>Lamp</h2>"],
	["bulletList", "<ul><li><p>Lamp</p></li></ul>"],
	["numberedList", "<ol><li><p>Lamp</p></li></ol>"],
	["quote", "<blockquote><p>Lamp</p></blockquote>"],
])("turns %s on and off, and shows it", async (name, html) => {
	const editor = makeEditor("<p>Lamp</p>");
	editor.commands.setTextSelection({ from: 1, to: 5 });
	render(<EditorTools editor={editor} labels={labels} tools={[...marks, title, ...blocks]} />);
	const tool = screen.getByRole("button", { name });
	expect(tool).toHaveAttribute("aria-pressed", "false");
	press(name);
	expect(editor.getHTML().replace(/<p><\/p>$/u, "")).toBe(html);
	expect(tool).toHaveAttribute("aria-pressed", "true");
	await vi.waitFor(() => {
		expect(editor.view.dom).toHaveFocus();
	});
	press(name);
	expect(editor.getHTML().replace(/<p><\/p>$/u, "")).toBe("<p>Lamp</p>");
	expect(tool).toHaveAttribute("aria-pressed", "false");
});

it("tells every tool's keys", () => {
	render(
		<EditorTools
			editor={makeEditor("")}
			labels={labels}
			tools={[...marks, title, ...blocks, ...history]}
			onLink={vi.fn()}
		/>,
	);
	const keys = screen
		.getAllByRole("button")
		.map(
			(tool) =>
				`${tool.getAttribute("aria-label") ?? ""} ${tool.getAttribute("aria-keyshortcuts")?.split(" ")[1] ?? ""}`,
		);
	expect(keys).toEqual([
		"bold Meta+B",
		"italic Meta+I",
		"strike Meta+Shift+S",
		"heading Meta+Alt+2",
		"bulletList Meta+Shift+8",
		"numberedList Meta+Shift+7",
		"quote Meta+Shift+B",
		"undo Meta+Z",
		"redo Meta+Shift+Z",
		"link Meta+K",
	]);
	const drawn = screen.getAllByRole("button").map((tool) => tool.querySelector("path")?.getAttribute("d"));
	expect(new Set(drawn).size).toBe(keys.length);
	expect(drawn.every((path) => /^[Mm]\d/u.test(path ?? ""))).toBe(true);
});

it("rests where a tool can't work, and steps back and forth through the changes", () => {
	const editor = makeEditor("<p>Lamp</p>");
	render(<EditorTools editor={editor} labels={labels} tools={[...marks, ...history]} />);
	const undo = screen.getByRole("button", { name: "undo" });
	const redo = screen.getByRole("button", { name: "redo" });
	expect(undo).toBeDisabled();
	expect(redo).toBeDisabled();
	expect(undo).not.toHaveAttribute("aria-pressed");
	act(() => {
		editor.commands.insertContent("Big ");
	});
	expect(undo).toBeEnabled();
	press("undo");
	expect(editor.getText()).toBe("Lamp");
	expect(undo).toBeDisabled();
	press("redo");
	expect(editor.getText()).toBe("Big Lamp");
	expect(redo).toBeDisabled();
	expect(screen.getByRole("button", { name: "bold" })).toBeEnabled();
	act(() => {
		editor.commands.setCodeBlock();
	});
	expect(screen.getByRole("button", { name: "bold" })).toBeDisabled();
});

it.each([
	["a code block", "<pre><code>Lamp</code></pre><p>Two</p>", 2],
	["a picture", '<img src="/a.png"><p>Two</p>', undefined],
])("offers no link in %s", (_, html, caret) => {
	const editor = makeEditor(html);
	const place = (at: number | undefined) => {
		act(() => {
			if (at === undefined) {
				editor.commands.setNodeSelection(0);
			} else {
				editor.commands.setTextSelection(at);
			}
		});
	};
	render(<EditorTools editor={editor} labels={labels} tools={marks} onLink={vi.fn()} />);
	place(caret);
	expect(screen.getByRole("button", { name: "link" })).toBeDisabled();
	place(editor.state.doc.content.size - 1);
	expect(screen.getByRole("button", { name: "link" })).toBeEnabled();
});

it("ends on the tool for links where one is wanted, and then on what the app adds", () => {
	const onLink = vi.fn();
	const editor = makeEditor('<p>Lamp <a href="/x">guide</a></p>');
	const { rerender } = render(<EditorTools editor={editor} labels={labels} tools={marks} />);
	expect(screen.queryByRole("button", { name: "link" })).not.toBeInTheDocument();
	rerender(
		<EditorTools editor={editor} labels={labels} tools={marks} onLink={onLink}>
			<button type="button">Product</button>
		</EditorTools>,
	);
	const link = screen.getByRole("button", { name: "link" });
	expect(link).toHaveAttribute("aria-pressed", "false");
	expect(link.parentElement).toHaveClass("baui-editor-group");
	expect(link.parentElement?.lastElementChild).toHaveTextContent("Product");
	act(() => {
		editor.commands.setTextSelection(8);
	});
	expect(link).toHaveAttribute("aria-pressed", "true");
	press("link");
	expect(onLink).toHaveBeenCalledOnce();
});
