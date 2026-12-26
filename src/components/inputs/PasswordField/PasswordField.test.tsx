import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import PasswordField from "./PasswordField";

const field = () => screen.getByLabelText<HTMLInputElement>("Password");
const show = () => screen.getByRole("button", { name: "Show password" });
const rules = [
	{ label: "At least 12 characters", test: (text: string) => text.length >= 12 },
	{ label: "A number", test: (text: string) => /\d/u.test(text) },
];

const exact = { label: "Nothing", test: (text: string) => text === "" };

it("is a native password input whose button shows the text", async () => {
	const ref = createRef<HTMLInputElement>();
	render(
		<PasswordField
			ref={ref}
			aria-label="Password"
			autoComplete="current-password"
			className="wide"
			showLabel="Show password"
			style={{ maxWidth: "320px" }}
		/>,
	);
	expect(field()).toBe(ref.current);
	expect(field()).toHaveAttribute("type", "password");
	expect(field()).toHaveAttribute("autocomplete", "current-password");
	expect(field()).toHaveAttribute("spellcheck", "false");
	expect(field()).toHaveAttribute("autocapitalize", "none");
	expect(field()).not.toHaveAttribute("aria-describedby");
	expect(document.querySelector(".baui-password-field")).toHaveClass("wide");
	expect(document.querySelector(".baui-password-field")).toHaveStyle({ maxWidth: "320px" });
	expect(screen.queryByRole("list")).toBeNull();
	const strokes = show().querySelectorAll("path").length;
	await userEvent.click(show());
	expect(field()).toHaveAttribute("type", "text");
	expect(show()).toHaveAttribute("aria-pressed", "true");
	expect(show().querySelectorAll("path")).toHaveLength(strokes - 1);
	expect(show().querySelector("path")?.getAttribute("d")).toMatch(/^M2\.5 12S6 5\.5/u);
	await userEvent.click(show());
	expect(field()).toHaveAttribute("type", "password");
	expect(show()).toHaveAttribute("aria-pressed", "false");
});

it("hides the text again when the form goes off", async () => {
	const submit = vi.fn((event: Event) => {
		event.preventDefault();
	});
	render(
		<form aria-label="Sign in">
			<PasswordField aria-label="Password" showLabel="Show password" />
		</form>,
	);
	const form = screen.getByRole("form");
	form.addEventListener("submit", submit);
	await userEvent.click(show());
	fireEvent.submit(form);
	expect(field()).toHaveAttribute("type", "password");
	expect(submit).toHaveBeenCalledOnce();
});

it("checks off each rule while people type", async () => {
	const onChange = vi.fn();
	render(
		<PasswordField
			aria-describedby="note"
			aria-label="Password"
			defaultValue="green"
			metLabel="done"
			rules={rules}
			showLabel="Show password"
			onChange={onChange}
		/>,
	);
	const list = screen.getByRole("list");
	expect(field()).toHaveAttribute("aria-describedby", `note ${list.id}`);
	const lines = () =>
		screen.getAllByRole("listitem").map((item) => [item.textContent, item.hasAttribute("data-met")]);
	expect(lines()).toEqual([
		["At least 12 characters", false],
		["A number", false],
	]);
	expect(list.querySelectorAll("circle")).toHaveLength(2);
	await userEvent.type(field(), "1");
	expect(onChange).toHaveBeenCalledOnce();
	expect(lines()).toEqual([
		["At least 12 characters", false],
		["A number done", true],
	]);
	expect(list.querySelectorAll("circle")).toHaveLength(1);
	expect(list.querySelectorAll("path")).toHaveLength(1);
});

it("reads the rules from a controlled value, and says nothing more without a text for it", () => {
	const { rerender } = render(
		<PasswordField aria-label="Password" rules={rules} showLabel="Show password" value="7" readOnly />,
	);
	expect(screen.getByText("A number").closest("[data-met]")).toHaveTextContent(/^A number$/u);
	rerender(<PasswordField aria-label="Password" rules={rules} showLabel="Show password" value="" readOnly />);
	expect(screen.getByText("A number").closest("[data-met]")).toBeNull();
});

it("starts the rules over with the form and turns the button off with the field", async () => {
	const { rerender } = render(
		<form aria-label="Sign in">
			<PasswordField aria-label="Password" rules={[...rules, exact]} showLabel="Show password" />
		</form>,
	);
	expect(screen.getByText("Nothing").closest("[data-met]")).not.toBeNull();
	await userEvent.type(field(), "1");
	expect(screen.getByText("Nothing").closest("[data-met]")).toBeNull();
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(screen.getByText("Nothing").closest("[data-met]")).not.toBeNull();
	});
	expect(screen.getByText("A number").closest("[data-met]")).toBeNull();
	rerender(<PasswordField aria-label="Password" showLabel="Show password" disabled />);
	expect(show()).toBeDisabled();
});

it("goes back to the first text with the form", async () => {
	render(
		<form aria-label="Sign in">
			<PasswordField aria-label="Password" defaultValue="green 7" rules={rules} showLabel="Show password" />
		</form>,
	);
	await userEvent.clear(field());
	expect(screen.getByText("A number").closest("[data-met]")).toBeNull();
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(screen.getByText("A number").closest("[data-met]")).not.toBeNull();
	});
});
