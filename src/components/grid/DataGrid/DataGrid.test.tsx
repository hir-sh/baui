import { screen, within } from "@testing-library/react";
import { grid, header, ids, labels, press, rows, setup, status } from "@tests/grid/items";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

it("describes each column once for the header, the cells and the compact record", () => {
	const ref = createRef<HTMLTableElement>();
	const { container } = setup({ ref, className: "stock", dir: "rtl", id: "items" });
	const table = screen.getByRole("table", { name: "Items" });
	expect(table).toBe(ref.current);
	expect(table).toHaveClass("baui-table", "stock");
	expect(table).toHaveAttribute("id", "items");
	expect(table).toHaveAttribute("data-compact", "controls");
	expect(container.firstChild).toHaveClass("baui-data-grid");
	expect(container.firstChild).toHaveAttribute("dir", "rtl");
	expect(container.firstChild).toHaveAttribute("lang", "en");
	expect(screen.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Item", "Name", "In stock"]);
	expect(header("Item")).toHaveAttribute("scope", "col");
	expect(header("Item")).not.toHaveAttribute("data-cell");
	expect(header("Name")).not.toHaveAttribute("data-cell");
	const first = within(screen.getAllByRole("row")[1] ?? table);
	expect(first.getByRole("rowheader", { name: "#1" })).toHaveAttribute("scope", "row");
	const [name, units] = first.getAllByRole("cell");
	expect(name).toHaveTextContent("Mug 10");
	expect(name).toHaveAttribute("data-cell", "primary");
	expect(name).not.toHaveAttribute("data-label");
	expect(name).not.toHaveAttribute("scope");
	expect(units).toHaveAttribute("data-label", "In stock");
	expect(ids()).toBe("12345");
	expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
	expect(container.querySelector("tfoot")).not.toBeInTheDocument();
	expect(status(container)).toBe("1–5 of 5");
});

it("keeps its columns on narrow screens when none has a place in the record, and hides as a whole", () => {
	const { container } = setup({ columns: [{ id: "name", header: "Name", value: ({ name }) => name }], hidden: true });
	expect(container.querySelector("table")).toHaveAttribute("data-compact", "false");
	expect(container.firstChild).not.toBeVisible();
});

it("gives the column that picks rows its place in the header and in every row", () => {
	setup({
		columns: [
			{
				id: "pick",
				header: "Pick",
				rowSelect: true,
				cell: ({ name }) => <input aria-label={name} type="checkbox" />,
			},
			{ id: "name", header: "Name", slot: "primary", value: ({ name }) => name },
		],
	});
	expect(header("Pick")).toHaveAttribute("data-cell", "select");
	expect(header("Name")).not.toHaveAttribute("data-cell");
	const boxes = screen.getAllByRole("checkbox");
	expect(boxes).toHaveLength(rows.length);
	expect(boxes.map((box) => box.closest("td")?.dataset["cell"])).toEqual(rows.map(() => "select"));
});

it("pages through the rows and starts again at the first page after a new order", async () => {
	const onPageChange = vi.fn();
	const { container, user } = setup({ defaultPage: 2, onPageChange, pageSize: 2 });
	const pages = within(screen.getByRole("navigation", { name: "Pages of items" }));
	expect(ids()).toBe("34");
	expect(pages.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
	expect(pages.getByText("3–4 of 5")).toHaveAttribute("aria-hidden", "true");
	expect(status(container)).toBe("3–4 of 5");
	await user.click(pages.getByRole("button", { name: "Next page" }));
	expect(ids()).toBe("5");
	expect(status(container)).toBe("5–5 of 5");
	expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
	await user.click(pages.getByRole("button", { name: "Previous page" }));
	expect(ids()).toBe("34");
	await user.click(press("Name"));
	expect(ids()).toBe("54");
	expect(onPageChange).toHaveBeenCalledTimes(2);
	expect(pages.queryByRole("combobox")).not.toBeInTheDocument();
});

it("shows the last page that exists after rows were filtered out, also when the app keeps the page", () => {
	const onPageChange = vi.fn();
	const { container, update } = setup({ onPageChange, page: 3, pageSize: 2 });
	expect(ids()).toBe("5");
	update({ onPageChange, page: 3, pageSize: 2, rows: rows.slice(0, 3) });
	expect(ids()).toBe("3");
	expect(status(container)).toBe("3–3 of 3");
	expect(screen.getByRole("button", { name: "Page 2" })).toHaveAttribute("aria-current", "page");
	update({ onPageChange, page: 3, pageSize: 2, rows: rows.slice(0, 2) });
	expect(ids()).toBe("12");
	expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
	update({ onPageChange, page: 3, pageSize: 2 });
	expect(ids()).toBe("5");
	expect(onPageChange).not.toHaveBeenCalled();
	update({ page: 0, pageSize: 2 });
	expect(ids()).toBe("12");
});

it("lets people pick the page size, also while everything fits on one page", async () => {
	const onPageSizeChange = vi.fn();
	const { update, user } = setup({ defaultPage: 3, defaultPageSize: 2, onPageSizeChange, pageSizes: [2, 10] });
	const picker = screen.getByRole("combobox", { name: "Per page" });
	expect(picker).toHaveValue("2");
	await user.selectOptions(picker, "10");
	expect(onPageSizeChange).toHaveBeenCalledExactlyOnceWith(10);
	expect(ids()).toBe("12345");
	await user.selectOptions(screen.getByRole("combobox", { name: "Per page" }), "2");
	expect(ids()).toBe("12");
	const { pageSize, ...unnamed } = labels;
	expect(pageSize).toBe("Per page");
	update({ labels: unnamed, pageSizes: [2, 10] });
	expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
});

it("replaces the table while it is empty or failed, and holds its place while loading", () => {
	const { container, update } = setup({ empty: <p>No items yet</p>, rows: [] });
	expect(screen.getByText("No items yet")).toBeVisible();
	expect(screen.queryByRole("table")).not.toBeInTheDocument();
	expect(status(container)).toBe("0–0 of 0");
	update({ empty: <p>No items yet</p> });
	expect(ids()).toBe("12345");
	update({ rows: [] });
	expect(screen.getByRole("cell", { name: "0–0 of 0" })).toBeVisible();
	update({ "aria-busy": "true", empty: <p>No items yet</p>, pageSize: 3, rows: [] });
	expect(screen.queryByText("No items yet")).not.toBeInTheDocument();
	expect(status(container)).toBe("Loading items");
	expect(screen.getByRole("table")).toHaveAttribute("aria-busy", "true");
	expect(screen.getAllByRole("row")).toHaveLength(1);
	expect(container.querySelectorAll("tbody tr[aria-hidden=true]")).toHaveLength(3);
	expect(container.querySelectorAll("tbody td .baui-skeleton")).toHaveLength(9);
	expect(container.querySelector("tbody th")).not.toBeInTheDocument();
	update({ "aria-busy": true, rows: [] });
	expect(container.querySelectorAll("tbody tr")).toHaveLength(5);
	update({ "aria-busy": true });
	expect(ids()).toBe("12345");
	update({ error: <p>Try again</p>, pageSize: 2 });
	expect(screen.getByText("Try again")).toBeVisible();
	expect(screen.queryByRole("table")).not.toBeInTheDocument();
	expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
	update({ error: false });
	expect(ids()).toBe("12345");
});

it("says in the table that there are no rows, without totals or pages", () => {
	const columns = [
		{ id: "name", header: "Name", footer: "Total" },
		{ id: "units", header: "In stock" },
	];
	const none = { ...labels, none: "No items yet" };
	const { container, update } = setup({ columns, labels: none, pageSize: 2, pageSizes: [2, 10], rows: [] });
	expect(screen.getByRole("cell", { name: "No items yet" })).toHaveAttribute("colspan", "2");
	expect(status(container)).toBe("No items yet");
	expect(container.querySelector("tfoot")).not.toBeInTheDocument();
	expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
	update({ columns, labels: none, pageSize: 2, pageSizes: [2, 10] });
	expect(screen.queryByText("No items yet")).not.toBeInTheDocument();
	expect(status(container)).toBe("1–2 of 5");
	expect(container.querySelector("tfoot")).toBeInTheDocument();
	expect(screen.getByRole("navigation")).toBeInTheDocument();
	update({ labels: none, page: 2, pageSize: 2, rows: [], server: {} });
	expect(screen.queryByText("No items yet"), "The first page may have rows").not.toBeInTheDocument();
	expect(screen.getByRole("navigation")).toBeInTheDocument();
});

it("announces no rows when loading failed, neither none nor the ones it no longer shows", () => {
	const error = <p role="alert">Try again</p>;
	const { container, update } = setup({ "aria-busy": true, rows: [] });
	expect(status(container)).toBe("Loading items");
	update({ error, rows: [] });
	expect(screen.getByRole("alert")).toHaveTextContent("Try again");
	expect(status(container)).toBe("");
	update({ error, pageSize: 2 });
	expect(status(container)).toBe("");
	update({ "aria-busy": true, error, pageSize: 2 });
	expect(status(container)).toBe("Loading items");
	update({ pageSize: 2 });
	expect(status(container)).toBe("1–2 of 5");
});

it("renders the first page, its order and its links on a server", () => {
	const html = renderToStaticMarkup(
		grid({
			defaultSort: { column: "units", direction: "descending" },
			pageHref: (page) => `?page=${String(page)}`,
			pageSize: 2,
		}),
	);
	document.body.innerHTML = html;
	expect(ids()).toBe("31");
	expect(screen.getByRole("link", { name: "Page 3" })).toHaveAttribute("href", "?page=3");
});
