import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import QuickAdd from "./QuickAdd";

const labels = { cancel: "Cancel", confirm: "Add", field: "Title", open: "Add task" };
const opener = () => screen.getByRole("button", { name: "Add task" });

it("adds one after the other and gives the focus back", async () => {
	const onAdd = vi.fn();
	render(<QuickAdd labels={labels} onAdd={onAdd} />);
	expect(document.body, "Nothing takes the focus on load").toHaveFocus();
	expect(opener().querySelector("svg path")).toBeInTheDocument();
	await userEvent.click(opener());
	const field = screen.getByRole("textbox", { name: "Title" });
	expect(field).toHaveFocus();
	await userEvent.type(field, "  Linen {Enter}");
	expect(onAdd.mock.calls).toEqual([["Linen"]]);
	expect(field).toHaveValue("");
	await userEvent.type(field, "Stand");
	await userEvent.click(screen.getByRole("button", { name: "Add" }));
	expect(onAdd).toHaveBeenLastCalledWith("Stand");
	expect(field).toHaveFocus();
	await userEvent.type(field, " {Enter}");
	expect(onAdd, "Spaces are no title").toHaveBeenCalledTimes(2);
	await userEvent.type(field, "Half a ti");
	await userEvent.keyboard("{ArrowLeft}");
	expect(field).toHaveFocus();
	expect(fireEvent.keyDown(field, { key: "Escape" }), "A dialog around it stays open").toBe(false);
	expect(opener()).toHaveFocus();
	await userEvent.click(opener());
	expect(screen.getByRole("textbox")).toHaveValue("");
	fireEvent.keyDown(screen.getByRole("button", { name: "Add" }), { key: "Escape" });
	await userEvent.click(opener());
	fireEvent.keyDown(screen.getByRole("button", { name: "Cancel" }), { key: "Escape" });
	await userEvent.click(opener());
	await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
	expect(opener()).toHaveFocus();
	expect(screen.queryByRole("textbox")).toBeNull();
});
