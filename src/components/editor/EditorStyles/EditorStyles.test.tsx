import { act, fireEvent, render, screen } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import { expect, it } from "vitest";

import EditorStyles from "./EditorStyles";

fakeBrowser();

const hidden = { hidden: true };

it("opens a menu with every style, and says which one the caret stands in", () => {
	const editor = makeEditor("<p>One</p><h2>Two</h2><h3>Three</h3><pre><code>Four</code></pre><h4>Five</h4>");
	render(<EditorStyles editor={editor} labels={labels} />);
	const [button] = screen.getAllByRole("button");
	const menu = screen.getByRole("menu", { ...hidden, name: "style" });
	expect(button).toHaveAttribute("popovertarget", menu.id);
	expect(button).toHaveAttribute("aria-haspopup", "menu");
	expect(button).toHaveClass("baui-editor-style");
	expect(button).toHaveAttribute("data-variant", "quiet");
	expect(screen.getByRole("group", { ...hidden, name: "style" })).toBeInTheDocument();
	const options = screen.getAllByRole("menuitemradio", hidden);
	expect(options.map((option) => option.textContent)).toEqual(["text", "heading", "subheading", "codeBlock"]);
	expect(options.map((option) => option.querySelector("[data-style]")?.getAttribute("data-style"))).toEqual([
		"text",
		"heading",
		"subheading",
		"codeBlock",
	]);
	for (const [place, name] of [
		[2, "text"],
		[7, "heading"],
		[12, "subheading"],
		[19, "codeBlock"],
		[25, "text"],
	] as const) {
		act(() => {
			editor.commands.setTextSelection(place);
		});
		expect(button).toHaveTextContent(name);
		expect(screen.getByRole("menuitemradio", { ...hidden, checked: true })).toHaveTextContent(name);
	}
});

it.each([
	["heading", "<h2>Lamp</h2>"],
	["subheading", "<h3>Lamp</h3>"],
	["codeBlock", "<pre><code>Lamp</code></pre>"],
	["text", "<p>Lamp</p>"],
])("makes the paragraph a %s", (name, html) => {
	const editor = makeEditor(name === "text" ? "<h2>Lamp</h2>" : "<p>Lamp</p>");
	render(<EditorStyles editor={editor} labels={labels} />);
	fireEvent.click(screen.getByRole("menuitemradio", { ...hidden, name }));
	expect(editor.getHTML().replace(/<p><\/p>$/u, "")).toBe(html);
});
