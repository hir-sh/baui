import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { expect, it, vi } from "vitest";

import PaginationLink from "@/components/navigation/PaginationLink";

import { pageItems } from "./pages";
import Pagination from "./Pagination";

it("names a result set by its heading and keeps your own links", () => {
	render(
		<>
			<h2 id="results">Invoices</h2>
			<Pagination aria-labelledby="results" className="pages" dir="rtl">
				<PaginationLink href="?p=2">2</PaginationLink>
			</Pagination>
		</>,
	);
	const pages = screen.getByRole("navigation", { name: "Invoices" });
	expect(pages).toHaveClass("baui-pagination", "pages");
	expect(pages).toHaveAttribute("dir", "rtl");
	expect(within(pages).getByRole("link")).toHaveAccessibleName("2");
	expect(pages.querySelector("p, select, button")).toBeNull();
});

it("links the first, last and nearby pages with gaps and arrows that work without scripts", () => {
	render(
		<Pagination
			aria-label="Orders"
			count={12}
			href={(page) => `?page=${String(page)}`}
			nextLabel="Next page"
			page={1}
			pageLabel={(page) => `Page ${String(page)}`}
			previousLabel="Previous page"
			range="1–20 of 230 orders"
		/>,
	);
	const pages = screen.getByRole("navigation", { name: "Orders" });
	expect(within(pages).getByText("1–20 of 230 orders")).toHaveClass("baui-pagination-range");
	const links = within(pages).getAllByRole("link");
	expect(links.map((link) => link.getAttribute("href")?.slice(6)).join()).toBe("1,1,2,3,4,5,12,2");
	expect(screen.getByRole("link", { name: "Page 1" })).toHaveAttribute("aria-current", "page");
	expect(screen.getByRole("link", { name: "Next page" })).toHaveAttribute("rel", "next");
	expect(screen.getByRole("link", { name: "Next page" })).not.toHaveAttribute("aria-current");
	expect(screen.getByRole("link", { name: "Next page" })).not.toHaveAttribute("aria-disabled");
	// Without onPageChange a click loads the page as usual.
	expect(fireEvent.click(screen.getByRole("link", { name: "Page 2" }))).toBe(true);
	// The arrow at the first page stays a link to the current page, marked unavailable.
	const back = screen.getByRole("link", { name: "Previous page" });
	expect(back).toHaveAttribute("aria-disabled", "true");
	expect(back).not.toHaveAttribute("rel");
	expect(fireEvent.click(back)).toBe(false);
	expect(pages.querySelector(".baui-pagination-gap")).toHaveTextContent("…");
});

it("shows the siblings you ask for and makes the next arrow unavailable on the last page", () => {
	render(
		<Pagination
			aria-label="Orders"
			count={20}
			href={(page) => `#${String(page)}`}
			nextLabel="Next"
			page={20}
			previousLabel="Previous"
			siblings={2}
		/>,
	);
	const pages = screen.getByRole("navigation");
	expect(
		within(pages)
			.getAllByRole("link")
			.map((link) => link.textContent),
	).toEqual(["", "1", "14", "15", "16", "17", "18", "19", "20", ""]);
	expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute("href", "#20");
	expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute("href", "#19");
	expect(screen.getByRole("link", { name: "20" })).toHaveAttribute("aria-current", "page");
});

it("lets scripts handle plain clicks on linked pages and leaves other clicks to the browser", async () => {
	const user = userEvent.setup();
	const handlePage = vi.fn();
	render(
		<Pagination
			aria-label="Orders"
			count={3}
			href={(page) => `#${String(page)}`}
			nextLabel="Next"
			page={2}
			previousLabel="Previous"
			onPageChange={handlePage}
		/>,
	);
	await user.click(screen.getByRole("link", { name: "3" }));
	expect(handlePage).toHaveBeenLastCalledWith(3);
	expect(window.location.hash).toBe("");
	for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
		fireEvent.click(screen.getByRole("link", { name: "Previous" }), { [modifier]: true });
	}
	fireEvent.click(screen.getByRole("link", { name: "Next" }), { button: 1 });
	expect(handlePage).toHaveBeenCalledOnce();
});

it("uses buttons without URLs and keeps disabled arrows focusable", async () => {
	const user = userEvent.setup();
	const handlePage = vi.fn();
	const { rerender } = render(
		<Pagination
			aria-label="Orders"
			count={2}
			nextLabel="Next"
			page={1}
			previousLabel="Previous"
			onPageChange={handlePage}
		/>,
	);
	const previous = screen.getByRole("button", { name: "Previous" });
	expect(previous).toHaveAttribute("aria-disabled", "true");
	expect(previous).toHaveAttribute("type", "button");
	expect(previous).not.toHaveAttribute("aria-current");
	await user.click(previous);
	expect(handlePage).not.toHaveBeenCalled();
	expect(screen.getByRole("button", { name: "1" })).toHaveAttribute("aria-current", "page");
	expect(screen.getByRole("button", { name: "2" })).not.toHaveAttribute("aria-current");
	await user.click(screen.getByRole("button", { name: "Next" }));
	expect(handlePage).toHaveBeenLastCalledWith(2);
	rerender(<Pagination aria-label="Orders" count={2} nextLabel="Next" page={2} previousLabel="Previous" />);
	expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
	expect(screen.getByRole("button", { name: "Previous" })).not.toHaveAttribute("aria-disabled");
	await user.click(screen.getByRole("button", { name: "1" }));
});

it("offers page sizes with a visible label", async () => {
	const user = userEvent.setup();
	const handleSize = vi.fn();
	render(
		<Pagination
			aria-label="Orders"
			pageSize={20}
			pageSizeLabel="Per page"
			pageSizes={[10, 20, 50]}
			onPageSizeChange={handleSize}
		/>,
	);
	const size = screen.getByRole("combobox", { name: "Per page" });
	expect(size).toHaveValue("20");
	await user.selectOptions(size, "50");
	expect(handleSize).toHaveBeenCalledExactlyOnceWith(50);
	expect(screen.queryByRole("link")).toBeNull();
	expect(screen.queryByRole("button")).toBeNull();
});

it("keeps the item count once there are enough pages and gives each control its own key", () => {
	const lists = [pageItems(6, 12, 1), pageItems(1, 20, 2), pageItems(2, 3, 1), pageItems(1, 4, 0)];
	expect(lists.join(" ")).toBe("1,gap-before,5,6,7,gap-after,12 1,2,3,4,5,6,7,gap-after,20 1,2,3 1,2,3,4");
	const failed = vi.spyOn(console, "error");
	render(
		<Pagination aria-label="Orders" count={3} href={String} nextLabel="Next" page={1} previousLabel="Previous" />,
	);
	render(<Pagination aria-label="Orders" count={3} nextLabel="Next" page={1} previousLabel="Previous" />);
	expect(failed).not.toHaveBeenCalled();
});

it("keeps the same arrows while paging, so focus stays on them", async () => {
	const user = userEvent.setup();
	const Pager = () => {
		const [page, setPage] = useState(1);
		return (
			<Pagination
				aria-label="Orders"
				count={5}
				nextLabel="Next"
				page={page}
				previousLabel="Previous"
				onPageChange={setPage}
			/>
		);
	};
	render(<Pager />);
	const forward = screen.getByRole("button", { name: "Next" });
	expect(forward.querySelector(".baui-chevron")).not.toBeNull();
	expect(screen.getByRole("button", { name: "Previous" }).querySelector(".baui-chevron")).not.toBeNull();
	await user.click(forward);
	await user.click(forward);
	expect(screen.getByRole("button", { name: "3" })).toHaveAttribute("aria-current", "page");
	expect(screen.getByRole("button", { name: "Next" })).toBe(forward);
	expect(forward).toHaveFocus();
	const { rerender } = render(
		<Pagination aria-label="Links" count={5} href={String} nextLabel="On" page={2} previousLabel="Back" />,
	);
	const back = screen.getByRole("link", { name: "Back" });
	rerender(<Pagination aria-label="Links" count={5} href={String} nextLabel="On" page={3} previousLabel="Back" />);
	expect(screen.getByRole("link", { name: "Back" })).toBe(back);
	rerender(<Pagination aria-label="Links" count={5} href={String} nextLabel="On" page={1} previousLabel="Back" />);
	expect(screen.getByRole("link", { name: "Back" })).toBe(back);
	expect(back).toHaveAttribute("aria-disabled", "true");
});

it("waits for every prop the pages or the picker need", () => {
	const paging = { count: 3, nextLabel: "Next", page: 1, previousLabel: "Previous" };
	const sizing = { onPageSizeChange: vi.fn(), pageSize: 10, pageSizeLabel: "Per page", pageSizes: [10, 20] };
	for (const key of Object.keys(paging)) {
		const { unmount } = render(<Pagination aria-label="Orders" {...paging} {...{ [key]: undefined }} />);
		expect(screen.queryByRole("button")).toBeNull();
		unmount();
	}
	for (const key of Object.keys(sizing)) {
		const { unmount } = render(<Pagination aria-label="Orders" {...sizing} {...{ [key]: undefined }} />);
		expect(screen.queryByRole("combobox")).toBeNull();
		unmount();
	}
});

it("shows a page outside the range as the nearest one and ignores picking the current page", async () => {
	const user = userEvent.setup();
	const handlePage = vi.fn();
	const { rerender } = render(
		<Pagination
			aria-label="Orders"
			count={12}
			nextLabel="Next"
			page={15}
			previousLabel="Previous"
			onPageChange={handlePage}
		/>,
	);
	expect(screen.getByRole("button", { name: "12" })).toHaveAttribute("aria-current", "page");
	expect(screen.getByRole("button", { name: "Next" })).toHaveAttribute("aria-disabled", "true");
	await user.click(screen.getByRole("button", { name: "12" }));
	expect(handlePage).not.toHaveBeenCalled();
	rerender(
		<Pagination
			aria-label="Orders"
			count={12}
			href={String}
			nextLabel="Next"
			page={0}
			previousLabel="Previous"
			onPageChange={handlePage}
		/>,
	);
	expect(screen.getByRole("link", { name: "1" })).toHaveAttribute("aria-current", "page");
	expect(fireEvent.click(screen.getByRole("link", { name: "1" }))).toBe(false);
	expect(fireEvent.click(screen.getByRole("link", { name: "1" }), { ctrlKey: true })).toBe(true);
	expect(fireEvent.click(screen.getByRole("link", { name: "Previous" }), { ctrlKey: true })).toBe(false);
	expect(handlePage).not.toHaveBeenCalled();
	await user.click(screen.getByRole("link", { name: "Next" }));
	expect(handlePage).toHaveBeenCalledExactlyOnceWith(2);
});
