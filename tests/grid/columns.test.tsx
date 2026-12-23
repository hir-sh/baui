import { within } from "@testing-library/react";
import { header, ids, type Item, press, rows, setup } from "@tests/grid/items";
import { expect, it, vi } from "vitest";

import type { DataGridColumn } from "@/types/grid";

const id: DataGridColumn<Item> = { id: "id", header: "Item", rowHeader: true, value: (item) => item.id };

it("sorts by numbers and text, keeps rows without a value last and leaves the given rows alone", async () => {
	const onSortChange = vi.fn();
	const { user } = setup({ onSortChange, rows: Object.freeze([...rows]) });
	expect(header("Item")).not.toHaveAttribute("aria-sort");
	expect(within(header("Item")).queryByRole("button")).not.toBeInTheDocument();
	await user.click(press("In stock"));
	expect(header("In stock")).toHaveAttribute("aria-sort", "descending");
	expect(ids()).toBe("31452");
	expect(onSortChange).toHaveBeenLastCalledWith({ column: "units", direction: "descending" });
	await user.click(press("In stock"));
	expect(header("In stock")).toHaveAttribute("aria-sort", "ascending");
	expect(ids()).toBe("51432");
	await user.click(press("Name"));
	expect(header("Name")).toHaveAttribute("aria-sort", "ascending");
	expect(header("In stock")).not.toHaveAttribute("aria-sort");
	expect(ids()).toBe("54321");
	await user.click(press("Name"));
	expect(ids()).toBe("12345");
	expect(onSortChange).toHaveBeenCalledTimes(4);
});

it("orders words by the language and every kind of missing value last", () => {
	const words = ["z", "ä", "", "a"].map((name, index) => ({
		id: index + 1,
		name,
		units: index === 0 ? Number.NaN : index,
	}));
	const byName = { column: "name", direction: "ascending" } as const;
	const { update } = setup({ defaultSort: byName, lang: "de", rows: words });
	expect(ids()).toBe("4213");
	update({ lang: "sv", rows: words });
	expect(ids()).toBe("4123");
	update({ rows: words, sort: { column: "units", direction: "descending" } });
	expect(ids()).toBe("4321");
	const partly = { id: "units", header: "In stock", value: ({ units }: Item) => (units === 2 ? undefined : units) };
	update({ columns: [id, partly], rows: words, sort: { column: "units", direction: "descending" } });
	expect(ids()).toBe("4213");
	update({ rows: words, sort: { column: "gone", direction: "descending" } });
	expect(ids()).toBe("1234");
});

it("uses a column's own comparison in both directions and ignores a column that cannot sort", () => {
	const byLength: DataGridColumn<Item> = {
		id: "length",
		header: "Length",
		cell: ({ name }) => name.length,
		compare: (a, b) => a.name.length - b.name.length,
		sortable: true,
	};
	const own = [id, byLength, { id: "note", header: "Note", sortable: true }];
	const { update } = setup({ columns: own, sort: { column: "length", direction: "ascending" } });
	expect(ids()).toBe("34251");
	update({ columns: own, sort: { column: "length", direction: "descending" } });
	expect(ids()).toBe("12534");
	update({ columns: own, sort: { column: "note", direction: "descending" } });
	expect(ids()).toBe("12345");
});

it("adds a totals row over the rows of every page", () => {
	const count = vi.fn((all: readonly Item[]) => `${String(all.length)} items`);
	const columns: DataGridColumn<Item>[] = [
		{ ...id, footer: "Total" },
		{ id: "name", header: "Name" },
		{ id: "units", header: "In stock", footer: count, slot: "field" },
	];
	const { container, update } = setup({ columns, pageSize: 2 });
	expect(ids()).toBe("12Total");
	const [total, blank, units] = container.querySelectorAll("tfoot tr > *");
	expect(total).toHaveTextContent("Total");
	expect(total).toHaveAttribute("scope", "row");
	expect(blank).toBeEmptyDOMElement();
	expect(units).toHaveTextContent("5 items");
	expect(units).toHaveAttribute("data-label", "In stock");
	update({ "aria-busy": true, columns, rows: [] });
	expect(container.querySelector("tfoot")).toHaveTextContent(/^Total$/u);
	expect(container.querySelectorAll("tfoot .baui-skeleton")).toHaveLength(1);
	update({ "aria-busy": true, columns });
	expect(container.querySelector("tfoot")).toHaveTextContent("Total5 items");
});

it("lines up a column of numbers from its header to its total", () => {
	const units: DataGridColumn<Item> = { id: "units", header: "In stock", align: "end", footer: 20 };
	const { container, update } = setup({ columns: [id, units] });
	const aligned = () => container.querySelectorAll("tr > [data-align=end]:nth-child(2)");
	const others = () => container.querySelectorAll("tr > [data-align]:not(:nth-child(2))");
	expect(aligned()).toHaveLength(rows.length + 2);
	expect(others()).toHaveLength(0);
	update({ columns: [id, { ...units, sortable: true }] });
	expect(aligned()).toHaveLength(rows.length + 2);
	update({ columns: [id, { id: "price", header: "Price", slot: "amount" }] });
	expect(header("Price")).toHaveAttribute("data-align", "end");
	expect(container.querySelector("table")).toHaveAttribute("data-compact", "controls");
});

it("marks only the date and the actions in the header, as DataTable asks", () => {
	const slots = ["id", "primary", "secondary", "date", "status", "field", "amount", "actions"] as const;
	const { container } = setup({ columns: slots.map((slot) => ({ id: slot, header: slot, slot })) });
	const marked = (row: string) =>
		Array.from(container.querySelectorAll(`${row} > *`), (cell) => cell.getAttribute("data-cell"));
	expect(marked("thead tr").filter(Boolean)).toEqual(["date", "actions"]);
	expect(marked("tbody tr:first-child")).toEqual(slots);
});
