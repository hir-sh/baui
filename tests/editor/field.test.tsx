import { act, fireEvent, render, screen } from "@testing-library/react";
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

it("counts the way back from a field that closes as no way in", async () => {
	const onFocus = vi.fn();
	const onBlur = vi.fn();
	render(<RichText aria-label="Body" defaultValue="<p>One</p>" labels={labels} onBlur={onBlur} onFocus={onFocus} />);
	const text = screen.getByRole("textbox", { name: "Body" });
	act(() => {
		text.focus();
	});
	fireEvent.keyDown(text, { ctrlKey: true, key: "k" });
	fireEvent.change(screen.getByRole("textbox", { name: "address" }), { target: { value: "/one" } });
	fireEvent.click(screen.getByRole("button", { name: "save" }));
	await vi.waitFor(() => {
		expect(text).toHaveFocus();
	});
	expect(onFocus).toHaveBeenCalledOnce();
	expect(onBlur).not.toHaveBeenCalled();
	for (const [listener, times] of [
		[onBlur, 1],
		[onFocus, 2],
	] as const) {
		act(() => {
			text[listener === onBlur ? "blur" : "focus"]();
		});
		expect(listener).toHaveBeenCalledTimes(times);
	}
});

it("counts the next way in after the app changed the text under the focus", () => {
	const onFocus = vi.fn();
	const body = (value: string) => <RichText aria-label="Body" labels={labels} value={value} onFocus={onFocus} />;
	const { rerender } = render(body("<p>One</p>"));
	const enter = () => {
		act(() => {
			screen.getByRole("textbox", { name: "Body" }).focus();
		});
	};
	enter();
	expect(onFocus).toHaveBeenCalledOnce();
	rerender(body(""));
	enter();
	expect(onFocus).toHaveBeenCalledTimes(2);
});

it("opens the field for an address on the keyboard of another alphabet", () => {
	render(<RichText aria-label="Body" defaultValue="<p>One</p>" labels={labels} />);
	fireEvent.keyDown(screen.getByRole("textbox", { name: "Body" }), { code: "KeyK", ctrlKey: true, key: "ن" });
	expect(screen.getByRole("textbox", { name: "address" })).toBeInTheDocument();
});

it("opens the field for an address with Caps Lock too, but not with Shift or where no link fits", () => {
	render(<RichText aria-label="Body" defaultValue="<pre><code>One</code></pre><p>Two</p>" labels={labels} />);
	const text = screen.getByRole("textbox", { name: "Body" });
	const field = () => screen.queryByRole("textbox", { name: "address" });
	const press = (key: string, shiftKey = false) => fireEvent.keyDown(text, { ctrlKey: true, key, shiftKey });
	press("k");
	expect(field()).not.toBeInTheDocument();
	fireEvent.click(screen.getByRole("button", { name: "html" }));
	fireEvent.change(screen.getByRole("textbox", { name: "html" }), { target: { value: "<p>Two</p>" } });
	fireEvent.click(screen.getByRole("button", { name: "html" }));
	press("K", true);
	expect(field()).not.toBeInTheDocument();
	press("K");
	expect(field()).toBeInTheDocument();
});

it("passes the choice about spelling on to the text", () => {
	render(<RichText aria-label="Body" labels={labels} spellCheck={false} />);
	expect(screen.getByRole("textbox", { name: "Body" })).toHaveAttribute("spellcheck", "false");
});
