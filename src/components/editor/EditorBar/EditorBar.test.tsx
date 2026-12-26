import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import EditorBar from "./EditorBar";

fakeBrowser();

const show = (props: Partial<ComponentProps<typeof EditorBar>> = {}) => {
	const events = { onLink: vi.fn(), onPictures: vi.fn(), onSource: vi.fn() };
	const editor = makeEditor("<p>Lamp</p>");
	render(<EditorBar editor={editor} labels={labels} source={false} tools={[]} {...events} {...props} />);
	return { ...events, bar: screen.getByRole("toolbar", { name: "toolbar" }), editor };
};

const names = (bar: HTMLElement) =>
	within(bar)
		.getAllByRole("button")
		.map((tool) => tool.getAttribute("aria-label") ?? tool.textContent);

const own = { icon: <i />, onSelect: vi.fn() };

it("has every tool in one row, the app's own beside the lists and behind the plus", () => {
	const { bar, editor, onLink, onSource } = show({
		tools: [
			{ ...own, id: "mark", label: "Mark" },
			{ ...own, id: "note", label: "Note", place: "bar" },
			{ ...own, id: "product", label: "Product", place: "insert" },
		],
	});
	expect(names(bar).join(" ")).toBe(
		"text bold italic strike link bulletList numberedList quote Mark Note insert undo redo html",
	);
	expect(bar).toHaveClass("baui-scroll-fade");
	expect(bar.parentElement).toHaveClass("baui-editor-bar");
	const items = screen.getAllByRole("menuitem", { hidden: true }).map((item) => item.textContent);
	expect(items).toEqual(["picture", "divider", "Product"]);
	fireEvent.click(screen.getByRole("button", { name: "link" }));
	expect(onLink).toHaveBeenCalledOnce();
	fireEvent.click(screen.getByRole("button", { name: "Note" }));
	expect(own.onSelect).toHaveBeenCalledExactlyOnceWith(editor);
	const html = screen.getByRole("button", { name: "html", pressed: false });
	expect(html).toHaveClass("baui-editor-tool", "baui-editor-view");
	expect(html).toHaveAttribute("data-variant", "quiet");
	fireEvent.click(html);
	expect(onSource).toHaveBeenCalledOnce();
});

it("shows where the app says its tool is on, and only then a state", () => {
	const { editor } = show({
		tools: [
			{ ...own, id: "title", isActive: (at) => at.isActive("heading"), label: "Title" },
			{ ...own, id: "note", label: "Note" },
		],
	});
	const tool = screen.getByRole("button", { name: "Title" });
	expect(tool).toHaveAttribute("aria-pressed", "false");
	expect(screen.getByRole("button", { name: "Note" })).not.toHaveAttribute("aria-pressed");
	act(() => {
		editor.commands.setHeading({ level: 2 });
	});
	expect(tool).toHaveAttribute("aria-pressed", "true");
});

it("leaves only the way back while the HTML shows", () => {
	const { bar } = show({ source: true });
	expect(names(bar)).toEqual(["html"]);
	expect(screen.getByText("htmlHint")).toHaveClass("baui-editor-hint");
	expect(screen.getByRole("button", { name: "html" })).toHaveAttribute("aria-pressed", "true");
});
