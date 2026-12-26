import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Textarea from "./Textarea";

it("keeps the initial rows and limits edits across lines", async () => {
	const user = userEvent.setup();
	render(<Textarea aria-label="Notes" className="memo" defaultValue="Draft" maxLength={9} rows={4} />);
	const notes = screen.getByRole("textbox", { name: "Notes" });
	expect(notes).toHaveClass("baui-textarea", "memo");
	expect(notes).toBeInstanceOf(HTMLTextAreaElement);
	expect(notes).toHaveValue("Draft");
	expect(notes).toHaveAttribute("rows", "4");
	await user.type(notes, "{End}{Enter}Memo");
	expect(notes).toHaveValue("Draft\nMem");
});

it("counts what is written, also after a reset", async () => {
	const user = userEvent.setup();
	render(
		<form aria-label="Order">
			<p id="tip">For the driver</p>
			<Textarea
				aria-describedby="tip"
				aria-label="Notes"
				countLabel={(length, max) => `${String(length)} of ${String(max)}`}
				defaultValue="Draft"
				maxLength={9}
			/>
		</form>,
	);
	const notes = screen.getByRole("textbox", { name: "Notes" });
	expect(notes).toHaveAccessibleDescription("For the driver 5 of 9");
	await user.type(notes, " two");
	expect(notes).toHaveAccessibleDescription("For the driver 9 of 9");
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(notes).toHaveAccessibleDescription("For the driver 5 of 9");
	});
});

it("counts a controlled text, and has no note without a label for it", () => {
	const onChange = vi.fn();
	const { rerender } = render(
		<Textarea
			aria-label="Notes"
			countLabel={(length) => `${String(length)} written`}
			value="Hello"
			onChange={onChange}
		/>,
	);
	const notes = screen.getByRole("textbox", { name: "Notes" });
	fireEvent.change(notes, { target: { value: "Hello you" } });
	expect(onChange).toHaveBeenCalledOnce();
	expect(notes).toHaveAccessibleDescription("5 written");
	rerender(<Textarea aria-label="Notes" countLabel={(length) => `${String(length)} written`} />);
	expect(screen.getByText(/written/u)).toBeInTheDocument();
	rerender(<Textarea aria-label="Notes" />);
	expect(screen.getByRole("textbox", { name: "Notes" })).not.toHaveAttribute("aria-describedby");
	expect(screen.queryByText(/written/u)).toBeNull();
});

it("counts what people wrote before the scripts ran", async () => {
	const field = <Textarea aria-label="Notes" countLabel={(length) => `${String(length)} written`} />;
	const container = document.body.appendChild(document.createElement("div"));
	container.innerHTML = renderToString(field);
	const notes = within(container).getByRole<HTMLTextAreaElement>("textbox", { name: "Notes" });
	expect(notes).toHaveAccessibleDescription("0 written");
	notes.value = "Hello";
	render(field, { container, hydrate: true });
	await waitFor(() => {
		expect(notes).toHaveAccessibleDescription("5 written");
	});
});

it("counts from nothing again after a reset, and hands its node to a new ref", async () => {
	const [first, second] = [vi.fn(), vi.fn()];
	const field = (ref: typeof first) => (
		<form aria-label="Note">
			<Textarea ref={ref} aria-label="Text" countLabel={(length) => `${String(length)} written`} />
		</form>
	);
	const { rerender } = render(field(first));
	const text = screen.getByRole("textbox");
	fireEvent.change(text, { target: { value: "Hello" } });
	expect(screen.getByText("5 written")).toBeInTheDocument();
	rerender(field(second));
	expect(second).toHaveBeenCalledWith(text);
	expect(screen.getByText("5 written")).toBeInTheDocument();
	screen.getByRole<HTMLFormElement>("form").reset();
	expect(await screen.findByText("0 written")).toBeInTheDocument();
});
