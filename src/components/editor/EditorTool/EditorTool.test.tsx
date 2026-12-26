import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import EditorTool from "./EditorTool";

it("draws the lines of a symbol, names it and says which keys do the same", () => {
	const onPress = vi.fn();
	render(<EditorTool icon="M4 12h16" keys="Shift+8" label="Bullet list" pressed onPress={onPress} />);
	const tool = screen.getByRole("button", { name: "Bullet list", pressed: true });
	expect(tool).toHaveClass("baui-editor-tool");
	expect(tool).toHaveAttribute("aria-keyshortcuts", "Control+Shift+8 Meta+Shift+8");
	expect(tool).toHaveAttribute("data-variant", "quiet");
	expect(tool.querySelector("path")).toHaveAttribute("d", "M4 12h16");
	expect(screen.getByRole("tooltip", { hidden: true })).toHaveTextContent("Bullet list");
	fireEvent.click(tool);
	expect(onPress).toHaveBeenCalledOnce();
});

it("takes an icon of the app, and rests while it can't work", () => {
	const onPress = vi.fn();
	render(<EditorTool icon={<i data-testid="own" />} label="Product" disabled onPress={onPress} />);
	const tool = screen.getByRole("button", { name: "Product" });
	expect(tool).toContainElement(screen.getByTestId("own"));
	expect(tool).not.toHaveAttribute("aria-pressed");
	expect(tool).not.toHaveAttribute("aria-keyshortcuts");
	fireEvent.click(tool);
	expect(onPress).not.toHaveBeenCalled();
});

it("leaves the focus in the text while a pointer presses it", () => {
	render(<EditorTool icon="M4 12h16" label="Bold" onPress={vi.fn()} />);
	const tool = screen.getByRole("button", { name: "Bold" });
	const press = createEvent.mouseDown(tool);
	fireEvent(tool, press);
	expect(press.defaultPrevented).toBe(true);
});
