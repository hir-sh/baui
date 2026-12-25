import { screen } from "@testing-library/react";
import { labels, press, setup } from "@tests/grid/items";
import { expect, it, vi } from "vitest";

import { orderColumns, shownColumns } from "@/shared/grid/columns";

const columns = {
	button: "Columns",
	earlier: (name: string) => `Move ${name} earlier`,
	later: (name: string) => `Move ${name} later`,
	moved: (name: string) => `${name} moved`,
};
const menu = { ...labels, columns };
const names = () => screen.getAllByRole("columnheader").map((cell) => cell.textContent);
const all = [
	{ id: "pick", rowSelect: true },
	{ id: "name" },
	{ id: "room" },
	{ id: "price" },
	{ id: "more", slot: "actions" },
];
const ids = (list: { id: string }[]) => list.map(({ id }) => id).join(" ");

it("orders the columns and keeps checkboxes first and actions last", () => {
	expect(ids(orderColumns(all))).toBe("pick name room price more");
	expect(ids(orderColumns(all, ["price", "name", "room"]))).toBe("pick price name room more");
	expect(ids(orderColumns(all, ["more", "price", "pick", "price", "gone", "name", "room"]))).toBe(
		"pick price name room more",
	);
});

it("puts a new column after the one before it", () => {
	expect(ids(orderColumns(all, ["price", "name"]))).toBe("pick price name room more");
	expect(ids(orderColumns(all, ["price", "room"])), "The first one starts").toBe("pick name price room more");
	expect(ids(shownColumns(all, { columnOrder: ["price"], hiddenColumns: ["room", "gone"] }))).toBe(
		"pick name price more",
	);
});

it("hides and moves columns through the menu in the header", async () => {
	const onColumnOrderChange = vi.fn();
	const onHiddenColumnsChange = vi.fn();
	const items = [
		{ id: "id", header: "Item", rowHeader: true, value: ({ id }: { id: number }) => id },
		{ id: "name", header: "Name", hideable: true, value: ({ name }: { name: string }) => name },
	];
	const { container, user } = setup({ columns: items, labels: menu, onColumnOrderChange, onHiddenColumnsChange });
	const list = container.querySelector<HTMLElement>(".baui-column-menu");
	expect(press("Columns")).toHaveAttribute("popovertarget", list?.id);
	expect(press("Columns")).toHaveClass("baui-grid-columns");
	list?.style.setProperty("display", "block");
	await user.click(press("Move Name earlier"));
	expect(onColumnOrderChange).toHaveBeenCalledExactlyOnceWith(["name", "id"]);
	expect(names()).toEqual(["Name", "Item", ""]);
	const listed = Array.from(list?.querySelectorAll("li") ?? [], (one) => one.textContent);
	expect(listed, "The menu shows the order too").toEqual(["Name", "Item"]);
	await user.click(screen.getByRole("checkbox", { name: "Name" }));
	expect(onHiddenColumnsChange).toHaveBeenCalledExactlyOnceWith(["name"]);
	expect(names()).toEqual(["Item", ""]);
});

it("keeps the button of the menu when the column of actions is hidden", () => {
	const items = [
		{ id: "id", header: "Item", value: ({ id }: { id: number }) => id },
		{ id: "more", header: "More", slot: "actions" as const, cell: () => "Edit" },
	];
	setup({ columns: items, hiddenColumns: ["more"], labels: menu });
	expect(screen.queryByText("Edit")).not.toBeInTheDocument();
	expect(press("Columns")).toBeVisible();
});

it("keeps the choice of the app, or starts with it", () => {
	const { container, update } = setup({ columnOrder: ["units", "id", "name"], hiddenColumns: ["name"] });
	expect(names()).toEqual(["In stock", "Item"]);
	expect(container.querySelector(".baui-column-menu")).not.toBeInTheDocument();
	expect(screen.queryByRole("button", { name: "Columns" })).not.toBeInTheDocument();
	update({ columnOrder: ["name"], hiddenColumns: [] });
	expect(names()).toEqual(["Item", "Name", "In stock"]);
});

it("starts with the first choice and then keeps its own", () => {
	setup({ defaultColumnOrder: ["name", "id"], defaultHiddenColumns: ["units"] });
	expect(names()).toEqual(["Name", "Item"]);
});
