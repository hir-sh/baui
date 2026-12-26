import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import CodeField from "./CodeField";

const field = () => screen.getByRole<HTMLInputElement>("textbox");
const cells = () => [...document.querySelectorAll(".baui-code-field > span > span")];
const next = () => cells().findIndex((cell) => cell.hasAttribute("data-next"));

it("is one native text input for a code from a message, drawn as cells", async () => {
	const ref = createRef<HTMLInputElement>();
	render(<CodeField ref={ref} aria-label="Code" className="wide" style={{ margin: 0 }} />);
	expect(field()).toBe(ref.current);
	expect(field()).toHaveAttribute("autocomplete", "one-time-code");
	expect(field()).toHaveAttribute("inputmode", "numeric");
	expect(field()).toHaveAttribute("pattern", String.raw`\d{6}`);
	expect(field()).toHaveAttribute("spellcheck", "false");
	expect(field()).not.toHaveAttribute("autocapitalize");
	expect(field().parentElement).toHaveClass("baui-code-field", "wide");
	expect(field().parentElement).toHaveStyle({ margin: 0 });
	expect(cells()).toHaveLength(6);
	expect(next()).toBe(0);
	await userEvent.type(field(), "48");
	expect(cells().map((cell) => cell.textContent)).toEqual(["4", "8", "", "", "", ""]);
	expect(next()).toBe(2);
});

it("drops everything but digits from a pasted code and reports a complete one once", async () => {
	const onChange = vi.fn();
	const onComplete = vi.fn();
	const onValueChange = vi.fn();
	render(<CodeField aria-label="Code" onChange={onChange} onComplete={onComplete} onValueChange={onValueChange} />);
	await userEvent.click(field());
	await userEvent.paste("48a");
	expect(onComplete).not.toHaveBeenCalled();
	await userEvent.clear(field());
	await userEvent.paste(" 482-913 77");
	expect(field()).toHaveValue("482913");
	expect(onValueChange).toHaveBeenLastCalledWith("482913");
	expect(onComplete).toHaveBeenCalledExactlyOnceWith("482913");
	expect(next()).toBe(5);
	await userEvent.type(field(), "5");
	expect(onComplete).toHaveBeenCalledOnce();
	expect(onChange).toHaveBeenCalled();
});

it("takes letters as capitals when asked, in any script", async () => {
	render(<CodeField aria-label="Code" length={4} letters />);
	expect(field()).toHaveAttribute("inputmode", "text");
	expect(field()).toHaveAttribute("autocapitalize", "characters");
	expect(field()).toHaveAttribute("pattern", String.raw`[\p{L}\p{N}]{4}`);
	await userEvent.type(field(), "a-7 é!z");
	expect(field()).toHaveValue("A7ÉZ");
});

it("goes on typing after the last character, but lets people select all", async () => {
	const onSelect = vi.fn();
	render(<CodeField aria-label="Code" defaultValue="482" onSelect={onSelect} />);
	await userEvent.click(field());
	field().setSelectionRange(1, 1);
	// jsdom reports a moved caret to React only with a key.
	fireEvent.keyUp(field());
	expect(field().selectionStart).toBe(3);
	expect(onSelect).toHaveBeenCalled();
	field().setSelectionRange(0, 3);
	fireEvent.keyUp(field());
	expect(field().selectionStart).toBe(0);
});

it("follows a controlled code and returns to the first one with the form", async () => {
	const { rerender } = render(<CodeField aria-label="Code" value="12" />);
	await userEvent.type(field(), "3");
	expect(field()).toHaveValue("12");
	rerender(
		<form aria-label="Sign in">
			<CodeField aria-label="Code" defaultValue="9" />
		</form>,
	);
	await userEvent.type(field(), "8");
	expect(field()).toHaveValue("98");
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(cells()[1]).toHaveTextContent("");
	});
	expect(field()).toHaveValue("9");
});
