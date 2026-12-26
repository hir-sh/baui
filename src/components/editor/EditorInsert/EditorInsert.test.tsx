import { fireEvent, render, screen } from "@testing-library/react";
import { fakeBrowser, makeEditor } from "@tests/editor/editor";
import { labels } from "@tests/editor/labels";
import { expect, it, vi } from "vitest";

import EditorInsert from "./EditorInsert";

fakeBrowser();

const hidden = { hidden: true };
const items = () => screen.getAllByRole("menuitem", hidden).map((item) => item.textContent);

it("offers a dividing line, and no picture that the app could not store", () => {
	const editor = makeEditor("<p>One</p>");
	render(<EditorInsert editor={editor} labels={labels} tools={[]} onPictures={undefined} />);
	const button = screen.getByRole("button", { name: "insert" });
	const menu = screen.getByRole("menu", { ...hidden, name: "insert" });
	expect(button).toHaveAttribute("popovertarget", menu.id);
	expect(button).toHaveAttribute("aria-haspopup", "menu");
	expect(button).toHaveAttribute("data-variant", "quiet");
	expect(items()).toEqual(["divider"]);
	expect(screen.queryByRole("group", hidden)).not.toBeInTheDocument();
	editor.commands.setTextSelection(4);
	fireEvent.click(screen.getByRole("menuitem", { ...hidden, name: "divider" }));
	expect(editor.getHTML()).toMatch(/^<p>One<\/p><hr>/u);
});

it("hands over the chosen pictures, also the same ones again", () => {
	const onPictures = vi.fn();
	render(<EditorInsert editor={makeEditor("")} labels={labels} tools={[]} onPictures={onPictures} />);
	const input = screen.getByLabelText<HTMLInputElement>("picture");
	const click = vi.spyOn(input, "click");
	fireEvent.click(screen.getByRole("menuitem", { ...hidden, name: "picture" }));
	expect(click).toHaveBeenCalledOnce();
	expect(input).toHaveAttribute("accept", "image/*");
	expect(input).toHaveAttribute("hidden");
	expect(input.multiple).toBe(true);
	const file = new File(["x"], "lamp.png", { type: "image/png" });
	const value = vi.spyOn(input, "value", "set");
	fireEvent.change(input, { target: { files: [file] } });
	expect(onPictures).toHaveBeenCalledExactlyOnceWith([file]);
	expect(value).toHaveBeenCalledWith("");
	fireEvent.change(input, { target: { files: null } });
	expect(onPictures).toHaveBeenLastCalledWith([]);
});

it("lists what the app adds in a group of its own", () => {
	const onSelect = vi.fn();
	const editor = makeEditor("");
	const tools = [{ icon: <i data-testid="bag" />, id: "product", label: "Product", onSelect }];
	render(<EditorInsert editor={editor} labels={labels} tools={tools} onPictures={vi.fn()} />);
	expect(items()).toEqual(["picture", "divider", "Product"]);
	const item = screen.getByRole("menuitem", { ...hidden, name: "Product" });
	expect(screen.getByRole("group", hidden)).toContainElement(item);
	expect(item).toContainElement(screen.getByTestId("bag"));
	fireEvent.click(item);
	expect(onSelect).toHaveBeenCalledExactlyOnceWith(editor);
});
