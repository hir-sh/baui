import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it } from "vitest";

import Input from "./Input";

it("exposes native email validation and the edited value through the input ref", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLInputElement>();
	render(<Input ref={ref} aria-label="Email" className="recipient" type="email" required />);
	const email = screen.getByRole("textbox", { name: "Email" });
	expect(email).toBe(ref.current);
	expect(email).toHaveClass("baui-input", "recipient");
	expect(email).toBeRequired();
	await user.type(email, "team");
	expect(ref.current?.validity.typeMismatch).toBe(true);
	await user.keyboard("@example.org");
	expect(email).toBeValid();
	expect(ref.current?.value).toBe("team@example.org");
});

it("places slots around the field and keeps props and the ref on the input", () => {
	const ref = createRef<HTMLInputElement>();
	const { rerender } = render(
		<Input ref={ref} aria-label="Search" className="query" end={<kbd>⌘K</kbd>} start={<svg />} type="search" />,
	);
	const search = screen.getByRole("searchbox", { name: "Search" });
	expect(ref.current).toBe(search);
	expect(search).toHaveClass("baui-input", "query");
	const group = search.parentElement;
	expect(group).toHaveClass("baui-input-group");
	expect([...(group?.children ?? [])].map((child) => child.className)).toEqual([
		"baui-input-start",
		"baui-input query",
		"baui-input-end",
	]);
	rerender(<Input aria-label="Search" end={<kbd>⌘K</kbd>} type="search" />);
	expect(group?.firstElementChild).toBe(search);
	rerender(<Input aria-label="Search" start={<svg />} type="search" />);
	expect(group?.lastElementChild).toBe(search);
});

it("makes room for a text prefix by its length and gives an icon the usual room", () => {
	const { rerender } = render(<Input aria-label="Price" start="USD" />);
	const group = screen.getByRole("textbox").parentElement;
	expect(group).toHaveTextContent("USD");
	const width = () => group?.style.getPropertyValue("--baui-input-prefix");
	expect(width()).toBe("3");
	rerender(<Input aria-label="Price" start="https://" />);
	expect(width()).toBe("5.5");
	rerender(<Input aria-label="Price" start={<svg />} />);
	expect(width()).toBe("");
});

it.each([
	["no slots", {}],
	["a null start", { start: null }],
	["a false start", { start: false }],
	["an empty end", { end: "" }],
	["a true end", { end: true }],
])("renders a bare input with %s", (_case, slots) => {
	render(<Input aria-label="Quantity" type="number" {...slots} />);
	expect(screen.getByRole("spinbutton", { name: "Quantity" }).parentElement).not.toHaveClass("baui-input-group");
});

it("leaves out an empty slot beside a filled one", () => {
	render(<Input aria-label="Amount" end={<abbr title="euro">EUR</abbr>} start={false} type="number" />);
	const amount = screen.getByRole("spinbutton", { name: "Amount" });
	expect(amount.previousElementSibling).toBeNull();
	expect(amount.nextElementSibling).toHaveClass("baui-input-end");
});
