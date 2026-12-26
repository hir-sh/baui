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
	expect(field()).toHaveClass("baui-input", "wide");
	expect(field()).toHaveStyle({ margin: 0 });
	expect(field().parentElement).toHaveClass("baui-code-field", { exact: true });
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
	await userEvent.keyboard("5");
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

it("rings the place of the caret and writes over what follows it once every cell is full", async () => {
	const onSelect = vi.fn();
	const onComplete = vi.fn();
	render(<CodeField aria-label="Code" defaultValue="48291" onComplete={onComplete} onSelect={onSelect} />);
	expect(next()).toBe(5);
	await userEvent.click(field());
	await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
	expect(onSelect).toHaveBeenCalled();
	expect(next()).toBe(1);
	await userEvent.keyboard("7");
	expect(field()).toHaveValue("478291");
	expect(onComplete).toHaveBeenLastCalledWith("478291");
	expect(next()).toBe(2);
	await userEvent.keyboard("5");
	expect(field()).toHaveValue("475291");
	expect(field().selectionStart).toBe(3);
	await userEvent.keyboard("{ArrowRight}{ArrowRight}{ArrowRight}");
	expect(next()).toBe(5);
	await userEvent.keyboard("3");
	expect(field()).toHaveValue("475291");
});

// jsdom has no layout: six cells of 50px each.
const click = (clientX: number, detail = 1) => {
	vi.spyOn(field(), "getBoundingClientRect").mockReturnValue(new DOMRect(100, 0, 300, 40));
	field().setSelectionRange(4, 4);
	fireEvent.click(field(), { clientX, detail });
	return [field().selectionStart, field().selectionEnd];
};

it("selects the character in a clicked cell, so the next one replaces it", () => {
	const onClick = vi.fn();
	render(<CodeField aria-label="Code" defaultValue="4829" onClick={onClick} />);
	expect(click(150)).toEqual([1, 2]);
	expect(click(199)).toEqual([1, 2]);
	expect(click(90)).toEqual([0, 1]);
	expect(click(400)).toEqual([4, 4]);
	expect(next()).toBe(4);
	expect(click(150, 2), "A double click selects everything").toEqual([4, 4]);
	field().setSelectionRange(0, 3);
	fireEvent.click(field(), { clientX: 150, detail: 1 });
	expect(field().selectionEnd).toBe(3);
	expect(onClick).toHaveBeenCalledTimes(6);
});

it("holds the clean code before it says that it is complete", async () => {
	const sent: unknown[] = [];
	render(
		<form
			aria-label="Sign in"
			onSubmit={(event) => {
				event.preventDefault();
				sent.push(new FormData(event.currentTarget).get("code"));
			}}
		>
			<CodeField
				aria-label="Code"
				name="code"
				letters
				onComplete={() => {
					screen.getByRole<HTMLFormElement>("form").requestSubmit();
				}}
			/>
		</form>,
	);
	await userEvent.click(field());
	await userEvent.paste("ab1 2cd");
	expect(sent).toEqual(["AB12CD"]);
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
