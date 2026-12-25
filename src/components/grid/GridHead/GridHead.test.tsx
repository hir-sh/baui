import { fireEvent, screen } from "@testing-library/react";
import { header, setup } from "@tests/grid/items";
import { expect, it, vi } from "vitest";

import type { DataGridColumn } from "@/types/grid";

const resize = (name: string) => `Width of ${name}`;
const base = { next: "Next", pages: "Pages", previous: "Previous", range: () => "" };
const line = (name: string) => screen.getByRole("separator", { name: resize(name) });
const widthOf = (name: string) => header(name).style.getPropertyValue("--baui-table-column");

// jsdom has no layout, so every cell is 160 pixels wide.
const wide = () => vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 160, 20));

it("gives every column but the last a line that sets its width", () => {
	wide();
	const onColumnWidthsChange = vi.fn();
	setup({ labels: { ...base, resize }, onColumnWidthsChange });
	expect(screen.getAllByRole("separator")).toHaveLength(2);
	expect(header("Name"), "Its name leaves out the line").toHaveAccessibleName("Name");
	expect(widthOf("Name")).toBe("");
	fireEvent.keyDown(line("Name"), { key: "ArrowRight" });
	expect(onColumnWidthsChange, "The others keep the width they had").toHaveBeenLastCalledWith({ id: 160, name: 176 });
	expect(widthOf("Name")).toBe("11rem");
	expect(widthOf("Item")).toBe("10rem");
	expect(widthOf("In stock"), "The last one takes the rest").toBe("");
	fireEvent.doubleClick(line("Name"));
	expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ id: 160 });
	expect(widthOf("Name")).toBe("");
});

it("brings back the first width of the app with a double press", () => {
	wide();
	const onColumnWidthsChange = vi.fn();
	setup({ defaultColumnWidths: { name: 320 }, labels: { ...base, resize }, onColumnWidthsChange });
	fireEvent.keyDown(line("Name"), { key: "ArrowRight" });
	expect(widthOf("Name")).toBe("11rem");
	fireEvent.doubleClick(line("Name"));
	expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ id: 160, name: 320 });
	expect(widthOf("Name")).toBe("20rem");
});

it("shows the width during a drag and tells the app only at its end", () => {
	wide();
	const onColumnWidthsChange = vi.fn();
	setup({ defaultColumnWidths: { name: 320 }, labels: { ...base, resize }, onColumnWidthsChange });
	const handle = Object.assign(line("Item"), { setPointerCapture: vi.fn() });
	expect(widthOf("Name")).toBe("20rem");
	fireEvent.pointerDown(handle, { button: 0 });
	fireEvent.pointerMove(handle);
	expect(widthOf("Item")).toBe("10rem");
	expect(widthOf("Name"), "A set width counts, not the measured one").toBe("20rem");
	expect(onColumnWidthsChange).not.toHaveBeenCalled();
	fireEvent.keyDown(handle, { key: "Escape" });
	expect(widthOf("Item")).toBe("");
});

it("keeps the widths of the app and leaves out the lines without a name for them", () => {
	const { update } = setup({ columnWidths: { id: 80 } });
	expect(widthOf("Item")).toBe("5rem");
	expect(screen.queryByRole("separator")).not.toBeInTheDocument();
	expect(header("Item")).not.toHaveAttribute("aria-label");
	update({ columnWidths: { id: 80, units: 200 }, labels: { ...base, resize } });
	fireEvent.keyDown(line("Item"), { key: "Enter" });
	expect(widthOf("Item"), "The app decides").toBe("5rem");
	expect(widthOf("In stock")).toBe("");
});

it("names a column of actions for screen readers beside the button of the menu", () => {
	const columns: DataGridColumn<{ id: number; name: string; units: number | null }>[] = [
		{ id: "name", header: "Name", slot: "primary", value: ({ name }) => name },
		{ id: "more", header: "Actions", slot: "actions" },
	];
	const { update } = setup({ columns });
	expect(header("Actions")).toHaveTextContent("Actions");
	expect(screen.getByText("Actions")).not.toHaveClass("baui-sr");
	const menu = { button: "Columns", earlier: String, later: String, moved: String };
	update({ columns, labels: { ...base, columns: menu } });
	expect(screen.getAllByRole("columnheader")).toHaveLength(2);
	const name = screen.getByText("Actions");
	expect(name).toHaveClass("baui-sr");
	expect(name.closest("th")).toContainElement(screen.getByRole("button", { name: "Columns" }));
});

it("sets no width for checkboxes and buttons, and leaves the rest to the last column with text", () => {
	wide();
	const onColumnWidthsChange = vi.fn();
	const columns = { button: "Columns", earlier: String, later: String, moved: String };
	const selection = { all: String, clear: "Clear", count: String, page: "Pick this page", row: String };
	setup({ labels: { ...base, columns, resize, selection }, onColumnWidthsChange });
	expect(screen.getAllByRole("separator").map((one) => one.ariaLabel)).toEqual(["Width of Item", "Width of Name"]);
	fireEvent.keyDown(line("Item"), { key: "ArrowRight" });
	expect(onColumnWidthsChange).toHaveBeenLastCalledWith({ id: 176, name: 160 });
	const button = screen.getByRole("button", { name: "Columns" });
	expect(button.closest("th")?.children, "No empty name beside it").toHaveLength(1);
});

it("lets go of its own width at the end of a drag when the app keeps another", () => {
	wide();
	setup({ columnWidths: { id: 80 }, labels: { ...base, resize } });
	const handle = Object.assign(line("Item"), { setPointerCapture: vi.fn() });
	fireEvent.pointerDown(handle, { button: 0 });
	fireEvent.pointerMove(handle);
	expect(widthOf("Item")).toBe("10rem");
	fireEvent.keyDown(handle, { key: "ArrowRight" });
	expect(widthOf("Item")).toBe("5rem");
});
