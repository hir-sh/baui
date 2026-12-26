import { act, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { createPortal } from "react-dom";
import { expect, it, vi } from "vitest";

import RichText from "@/components/editor/RichText";

import { fakeBrowser } from "./editor";
import { labels } from "./labels";

fakeBrowser();

it("takes its name from the heading that the app points at", () => {
	render(
		<>
			<h2 id="heading">Article</h2>
			<RichText aria-labelledby="heading" labels={labels} />
		</>,
	);
	expect(screen.getByRole("textbox", { name: "Article" })).toHaveClass("baui-editor-text");
});

it("keeps the names of two editors within labels apart", () => {
	const page = document.body.appendChild(document.createElement("div"));
	const places = ["First", "Second"].map((name) => {
		const label = page.appendChild(document.createElement("label"));
		label.textContent = name;
		return createPortal(<RichText key={name} labels={labels} />, label);
	});
	render(places);
	const [first, second] = Array.from(page.querySelectorAll("label"), ({ id }) => id);
	expect(first).toMatch(/.-label-0$/u);
	expect(second).toMatch(/.-label-0$/u);
	expect(first).not.toBe(second);
	expect(document.querySelectorAll(`[role=textbox][aria-labelledby="${String(second)}"]`)).toHaveLength(1);
});

it("tells the app when the focus enters and leaves, also through its label", () => {
	const onFocus = vi.fn();
	const onBlur = vi.fn();
	const ref = createRef<HTMLTextAreaElement>();
	render(<RichText ref={ref} aria-label="Body" labels={labels} onBlur={onBlur} onFocus={onFocus} />);
	act(() => {
		ref.current?.focus();
	});
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveFocus();
	expect(onFocus).toHaveBeenCalledOnce();
	const tool = screen.getByRole("button", { name: "bold" });
	act(() => {
		tool.focus();
	});
	expect(onFocus).toHaveBeenCalledOnce();
	expect(onBlur).not.toHaveBeenCalled();
	act(() => {
		tool.blur();
	});
	expect(onBlur).toHaveBeenCalledOnce();
});
