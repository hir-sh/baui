import { screen, within } from "@testing-library/react";
import { labels, press, setup, status } from "@tests/grid/items";
import { expect, it, vi } from "vitest";

const pager = () => screen.queryByRole("navigation", { name: "Pages of items" });
const rowNumbers = /\d–\d/u;

it("says that rows load in place of row numbers, beside the pages and to screen readers", () => {
	const sized = { onPageChange: vi.fn(), onPageSizeChange: vi.fn(), pageSize: 10, pageSizes: [10, 20] };
	const { container, update } = setup({ ...sized, "aria-busy": true, rows: [] });
	expect(pager()).toHaveTextContent("Loading items");
	expect(status(container)).toBe("Loading items");
	expect(container).not.toHaveTextContent(rowNumbers);
	update({ ...sized, "aria-busy": true, page: 3, server: { total: 25 } });
	expect(pager()).toHaveTextContent("Loading items");
	expect(container).not.toHaveTextContent(rowNumbers);
	update({ ...sized, "aria-busy": true, labels: { ...labels, loading: undefined }, page: 3, server: { total: 25 } });
	expect(container.querySelector(".baui-pagination-range")).not.toBeInTheDocument();
	expect(container).not.toHaveTextContent(rowNumbers);
	update({ ...sized, page: 3, server: { total: 25 } });
	expect(pager()).toHaveTextContent("21–25 of 25");
	expect(pager()).not.toHaveTextContent("Loading items");
});

it("keeps the pages below an empty page that is not the first, as the way back", async () => {
	const onPageChange = vi.fn();
	const props = { empty: <p>No items yet</p>, onPageChange, pageSize: 5, rows: [] };
	const { update, user } = setup({ ...props, page: 3, server: { hasNext: false } });
	expect(screen.getByText("No items yet")).toBeVisible();
	expect(screen.queryByRole("table")).not.toBeInTheDocument();
	expect(pager()).not.toHaveTextContent(rowNumbers);
	const previous = press("Previous page");
	await user.click(previous);
	expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
	update({ ...props, "aria-busy": true, page: 2, server: { hasNext: true } });
	expect(previous).toHaveFocus();
	update({ ...props, page: 1, server: { hasNext: false } });
	expect(pager()).not.toBeInTheDocument();
	update({ ...props, error: <p>Try again</p>, page: 3, server: { hasNext: false } });
	expect(pager()).not.toBeInTheDocument();
});

it("links to the last page from a URL past the end, also when only one page is left", () => {
	const props = { empty: <p>No items yet</p>, pageHref: (page: number) => `?page=${String(page)}`, rows: [] };
	const { update } = setup({ ...props, page: 9, pageSize: 10, server: { total: 70 } });
	expect(screen.getByRole("link", { name: "Page 7" })).toHaveAttribute("href", "?page=7");
	update({ ...props, page: 9, pageSize: 10, server: { total: 5 } });
	expect(screen.getByRole("link", { name: "Page 1" })).toHaveAttribute("href", "?page=1");
	for (const page of [1, 9]) {
		update({ ...props, page, pageSize: 10, server: { total: 0 } });
		expect(screen.getByText("No items yet")).toBeVisible();
		expect(pager()).not.toBeInTheDocument();
	}
});

it("keeps the pressed button and its focus while the first page loads without a total", async () => {
	const props = { onPageChange: vi.fn(), pageSize: 5 };
	const { update, user } = setup({ ...props, page: 2, server: { total: 12 } });
	const previous = press("Previous page");
	await user.click(previous);
	update({ ...props, "aria-busy": true, page: 1, rows: [], server: {} });
	expect(previous).toBeInTheDocument();
	expect(previous).toHaveFocus();
	update({ ...props, page: 1, server: { total: 12 } });
	expect(previous).toHaveFocus();
	update({ ...props, page: 1, server: {} });
	expect(within(document.body).queryByRole("navigation")).not.toBeInTheDocument();
	update({ ...props, "aria-busy": true, page: 1, server: {} });
	expect(pager()).not.toBeInTheDocument();
});

it("leads on from an empty first page when a server has more, for example after it filtered a page", async () => {
	const onPageChange = vi.fn();
	const props = { empty: <p>No items here</p>, onPageChange, page: 1, pageSize: 5, rows: [] };
	const { update, user } = setup({ ...props, server: { hasNext: true } });
	expect(screen.getByText("No items here")).toBeVisible();
	await user.click(press("Next page"));
	expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
	update({ ...props, server: { hasNext: true, total: 0 } });
	expect(pager()).not.toBeInTheDocument();
});

it("puts a placeholder where text will stand, and waits with the totals too", () => {
	const columns = [
		{ id: "pick", header: "Pick", rowSelect: true },
		{ id: "name", header: "Name", footer: () => "None yet", value: ({ name }: { name: string }) => name },
		{ id: "more", header: "More", slot: "actions" as const },
	];
	const { container, update } = setup({ "aria-busy": true, columns, pageSize: 1, rows: [] });
	const places = Array.from(container.querySelectorAll("tbody td"), (cell) => cell.children.length);
	expect(places, "Not below a checkbox or a button").toEqual([0, 1, 0]);
	expect(container.querySelectorAll("tfoot .baui-grid-wait")).toHaveLength(1);
	expect(screen.queryByText("None yet")).not.toBeInTheDocument();
	update({ columns, labels: { ...labels, none: "No items yet" }, rows: [] });
	expect(screen.getByRole("cell", { name: "No items yet" })).toHaveClass("baui-grid-none");
});
