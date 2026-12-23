import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import { CommandPalette } from "@/index";

const items = ["Home", "Orders", "Products"].map((label) => ({ href: `#${label}`, id: label, label }));
const onSelect = vi.fn();

const field = () => screen.getByRole("textbox");

const view = () => {
	Element.prototype.scrollTo = () => undefined;
	HTMLDialogElement.prototype.close = () => undefined;
	render(
		<CommandPalette
			aria-label="Search"
			closeLabel="Close"
			empty="No results"
			groups={[{ items, label: "Pages" }]}
			id="search"
			open
			onSelect={onSelect}
		/>,
	);
	field().focus();
};
const result = (name: string) => screen.getByRole("link", { name });
const close = () => screen.getByRole("button", { name: "Close" });
const point = (name: string, pointerType = "mouse") => fireEvent.pointerMove(result(name), { pointerType });
const press = (key: string) => fireEvent.keyDown(document.activeElement ?? document.body, { key });
const pointed = () => Array.from(document.querySelectorAll("[data-pointed]"), (row) => row.textContent);

it("marks the result under the pointer, and Enter in the field opens it", () => {
	view();
	expect(pointed()).toEqual([]);
	point("Products");
	point("Orders");
	expect(pointed()).toEqual(["Orders"]);
	expect(field()).toHaveFocus();
	press("Enter");
	expect(onSelect).toHaveBeenCalledExactlyOnceWith("Orders", expect.anything());
});

it("goes on from the pointer with the arrow keys, and gives the mark back when the pointer moves again", () => {
	view();
	point("Orders");
	press("ArrowDown");
	expect(result("Products")).toHaveFocus();
	expect(pointed()).toEqual([]);
	point("Products");
	expect(result("Products")).toHaveFocus();
	point("Orders");
	expect(field()).toHaveFocus();
	press("ArrowUp");
	expect(result("Home")).toHaveFocus();
});

it("forgets the pointer when it leaves the results and when people type", async () => {
	const user = userEvent.setup();
	view();
	point("Orders");
	fireEvent.pointerLeave(document.querySelector(".baui-command-results") ?? document.body);
	expect(pointed()).toEqual([]);
	point("Orders");
	await user.type(field(), "o");
	expect(pointed()).toEqual([]);
});

it("leaves the focus alone under a finger that scrolls and on the close button", () => {
	view();
	press("ArrowDown");
	point("Orders", "touch");
	expect(pointed()).toEqual([]);
	expect(result("Home")).toHaveFocus();
	close().focus();
	point("Orders");
	expect(pointed()).toEqual(["Orders"]);
	expect(close()).toHaveFocus();
});
