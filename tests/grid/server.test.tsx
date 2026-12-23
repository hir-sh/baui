import { screen } from "@testing-library/react";
import { header, ids, labels, press, type Props, setup, status } from "@tests/grid/items";
import { expect, expectTypeOf, it, vi } from "vitest";

it("shows a server's page as it is and asks for the next order and page", async () => {
	const onPageChange = vi.fn();
	const onSortChange = vi.fn();
	const props = {
		onPageChange,
		onSortChange,
		pageSize: 5,
		server: { total: 12 },
		sort: { column: "name", direction: "ascending" },
	} as const;
	const { container, update, user } = setup({ ...props, page: 2 });
	expect(ids()).toBe("12345");
	expect(status(container)).toBe("6–10 of 12");
	await user.click(press("Name"));
	expect(onSortChange).toHaveBeenCalledExactlyOnceWith({ column: "name", direction: "descending" });
	await user.click(press("Next page"));
	expect(onPageChange).toHaveBeenCalledExactlyOnceWith(3);
	expect(ids()).toBe("12345");
	update({ ...props, page: 3, server: { total: 7 }, "aria-busy": true });
	expect(onPageChange).toHaveBeenCalledTimes(1);
	update({ ...props, page: 3, server: { total: 7 } });
	expect(onPageChange).toHaveBeenLastCalledWith(2);
	update({ ...props, page: 3, server: { total: 7 } });
	expect(onPageChange).toHaveBeenCalledTimes(2);
	update({ ...props, page: 2, server: { total: 7 } });
	update({ ...props, page: 2, server: { total: 3 } });
	expect(onPageChange).toHaveBeenLastCalledWith(1);
	update({ ...props, page: 9, server: {} });
	expect(onPageChange).toHaveBeenCalledTimes(3);
	expect(status(container)).toBe("41–45 of many");
});

it("pages through results whose total a server does not know", async () => {
	const onPageChange = vi.fn();
	const props = { onPageChange, pageSize: 5 };
	const { container, update, user } = setup({ ...props, page: 1, server: { hasNext: true } });
	expect(status(container)).toBe("1–5 of many");
	expect(press("Previous page")).toHaveAttribute("aria-disabled", "true");
	await user.click(press("Next page"));
	expect(onPageChange).toHaveBeenCalledExactlyOnceWith(2);
	update({ ...props, page: 2, server: {} });
	expect(press("Next page")).toHaveAttribute("aria-disabled", "true");
	update({ ...props, page: 1, server: {} });
	expect(screen.queryByRole("navigation")).not.toBeInTheDocument();
});

it("asks in its types for the size of a server's page", () => {
	type Given = Pick<Props, "columns" | "labels" | "rowId" | "rows">;
	expectTypeOf<Given & { server: { hasNext: true } }>().not.toExtend<Props>();
	expectTypeOf<Given & { server: { total: number } }>().not.toExtend<Props>();
	expectTypeOf<Given & { pageSize: number; server: { hasNext: true } }>().toExtend<Props>();
	expectTypeOf<Given & { defaultPageSize: number }>().toExtend<Props>();
	expectTypeOf<Given>().toExtend<Props>();
	const { container } = setup({ defaultPage: 2, pageSize: 5, server: { hasNext: true } });
	expect(status(container)).toBe("6–10 of many");
});

it("leaves sorting and paging to a form and links while nothing handles them", () => {
	const taken = vi.fn();
	const { container, update } = setup({
		defaultSort: { column: "units", direction: "descending" },
		pageHref: (page) => `?page=${String(page)}`,
		pageSize: 5,
		server: { total: 12 },
		sortName: "sort",
	});
	const name = press("Name");
	expect(name).toHaveAttribute("type", "submit");
	expect(name).toHaveAttribute("name", "sort");
	expect(name).toHaveAttribute("value", "name.ascending");
	expect(press("In stock")).toHaveAttribute("value", "units.ascending");
	expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute("href", "?page=2");
	container.addEventListener("click", (event) => {
		taken(event.defaultPrevented);
		event.preventDefault();
	});
	name.click();
	expect(taken).toHaveBeenCalledExactlyOnceWith(false);
	expect(header("In stock")).toHaveAttribute("aria-sort", "descending");
	update({ sort: { column: "name", direction: "ascending" }, sortName: "sort" });
	expect(press("Name")).toHaveAttribute("type", "submit");
	expect(press("Name")).toHaveAttribute("value", "name.descending");
	update();
	expect(press("Name")).toHaveAttribute("type", "button");
	expect(press("Name")).not.toHaveAttribute("name");
	expect(press("Name")).not.toHaveAttribute("value");
});

it("takes the press before a surrounding form submits, and shows pages in the reader's digits", async () => {
	const taken = vi.fn();
	const digits = new Intl.NumberFormat("ar-EG");
	const { container, user } = setup({
		defaultPageSize: 2,
		labels: { ...labels, number: (value) => digits.format(value), page: undefined },
		pageSizes: [2, 10],
		sortName: "sort",
	});
	container.addEventListener("click", (event) => {
		taken(event.defaultPrevented);
	});
	await user.click(press("Name"));
	expect(taken).toHaveBeenCalledExactlyOnceWith(true);
	expect(ids()).toBe("54");
	expect(press("١")).toHaveAttribute("aria-current", "page");
	expect(screen.getByRole("option", { name: "١٠" })).toHaveValue("10");
});
