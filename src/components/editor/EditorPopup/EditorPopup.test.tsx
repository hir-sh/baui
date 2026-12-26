import { act, render, screen } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { beforeEach, expect, it, vi } from "vitest";

import EditorPopup from "./EditorPopup";

fakeBrowser();

beforeEach(() => {
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function box(this: HTMLElement) {
		return this.tagName === "IMG" ? new DOMRect(50, 200, 300, 150) : new DOMRect(10, 5, 600, 400);
	});
});

const show = (html: string, open = true) => {
	const editor = makeEditor(html);
	const popup = (shown: boolean) => (
		<EditorPopup className="own" editor={editor} open={shown}>
			Tools
		</EditorPopup>
	);
	const { container, rerender } = render(popup(open));
	const mark = container.querySelector<HTMLElement>(".baui-editor-mark");
	const place = () => [mark?.style.left, mark?.style.top, mark?.style.width, mark?.style.height];
	return {
		editor,
		place,
		set: (shown: boolean) => {
			rerender(popup(shown));
		},
	};
};

it("puts its mark at the caret and over the chosen words, within the editor", () => {
	const { editor, place } = show("<p>One two</p>");
	const panel = screen.getByText("Tools");
	expect(panel).toHaveClass("baui-editor-popup", "own");
	expect(panel).toHaveAttribute("popover", "manual");
	expect(panel).toHaveAttribute("data-open");
	expect(place()).toEqual(["20px", "15px", "0px", "20px"]);
	const wide = { bottom: 90, height: 30, left: 60, right: 260, top: 60, width: 200, x: 60, y: 60 };
	Object.assign(Range.prototype, { getClientRects: () => [wide] });
	act(() => {
		editor.commands.setTextSelection({ from: 1, to: 4 });
	});
	expect(place()).toEqual(["50px", "55px", "200px", "30px"]);
});

it("puts its mark over a chosen picture", () => {
	const { editor, place } = show('<p>One</p><img src="/lamp.png">');
	act(() => {
		editor.commands.setNodeSelection(5);
	});
	expect(place()).toEqual(["40px", "195px", "300px", "150px"]);
	expect(document.querySelector("[data-below]")).toBeNull();
});

it("is empty and stays where it was while closed", () => {
	const { place, set } = show("<p>One</p>", false);
	expect(screen.queryByText("Tools")).not.toBeInTheDocument();
	expect(place()).toEqual(["", "", "", ""]);
	set(true);
	expect(screen.getByText("Tools")).toHaveAttribute("data-open");
	expect(place()).toEqual(["20px", "15px", "0px", "20px"]);
});

it.each([
	[60, true],
	[79, true],
	[80, false],
])("goes below words that start at %d, right below the bar", (top, below) => {
	const editor = makeEditor("<p>One</p>");
	vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 10, 600, 35));
	Object.assign(Range.prototype, { getClientRects: () => [new DOMRect(30, top, 100, 20)] });
	const { container } = render(
		<>
			<div className="baui-editor-bar" />
			<EditorPopup editor={editor} open>
				Tools
			</EditorPopup>
		</>,
	);
	expect(container.querySelector(".baui-editor-mark")?.hasAttribute("data-below")).toBe(below);
});
