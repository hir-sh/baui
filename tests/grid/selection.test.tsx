import { screen } from "@testing-library/react";
import { type Item, labels, press, rows, setup } from "@tests/grid/items";
import { expect, it, vi } from "vitest";

const selection = {
	all: (total: number | undefined) => `Pick all ${String(total)}`,
	clear: "Clear",
	count: (count: number | undefined) => `${count === undefined ? "All" : String(count)} picked`,
	page: "Pick this page",
	row: (name: string) => `Pick ${name}`,
};
const picking = { labels: { ...labels, selection } };
const box = (name: string) => screen.getByRole<HTMLInputElement>("checkbox", { name });
const picked = () =>
	screen
		.getAllByRole<HTMLInputElement>("checkbox")
		.filter((input) => input.checked)
		.map((input) => input.labels?.[0]?.textContent);
const bar = () => screen.queryByRole("group", { name: /picked/u });

it("picks single rows and offers what to do with them", async () => {
	const onSelectedChange = vi.fn();
	const pack = vi.fn();
	const { container, user } = setup({
		...picking,
		actions: (chosen, clear) => (
			<button
				type="button"
				onClick={() => {
					pack(chosen);
					clear();
				}}
			>
				Pack
			</button>
		),
		onSelectedChange,
		pageSize: 2,
	});
	expect(bar()).not.toBeInTheDocument();
	for (const name of ["Pick this page", "Pick 2"]) {
		expect(box(name).closest(".baui-grid-pick")).not.toBeNull();
	}
	expect(box("Pick this page").closest("th")).toHaveTextContent(/^Pick this page$/u);
	await user.click(box("Pick 2"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["2"]);
	expect(box("Pick this page").indeterminate).toBe(true);
	expect(screen.queryByRole("button", { name: /Pick all/u }), "First the whole page").not.toBeInTheDocument();
	expect(bar()).toHaveAccessibleName("1 picked");
	const said = Array.from(container.querySelectorAll("[aria-live=polite]"), (one) => one.textContent);
	expect(said).toContain("1 picked");
	await user.click(press("Next page"));
	await user.click(box("Pick 3"));
	expect(onSelectedChange, "Rows of other pages stay").toHaveBeenLastCalledWith(["2", "3"]);
	await user.click(box("Pick 3"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["2"]);
	await user.click(press("Pack"));
	expect(pack).toHaveBeenCalledExactlyOnceWith(["2"]);
	expect(onSelectedChange).toHaveBeenLastCalledWith([]);
	expect(bar()).not.toBeInTheDocument();
});

it("picks the page, then the rows of every page, and clears them", async () => {
	const onSelectedChange = vi.fn();
	const { user } = setup({ ...picking, onSelectedChange, pageSize: 2 });
	expect(box("Pick this page").indeterminate).toBe(false);
	await user.click(box("Pick this page"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2"]);
	expect(box("Pick this page")).toBeChecked();
	expect(box("Pick this page").indeterminate).toBe(false);
	await user.click(press("Pick all 5"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "2", "3", "4", "5"]);
	expect(screen.queryByRole("button", { name: "Pick all 5" })).not.toBeInTheDocument();
	await user.click(box("Pick this page"));
	expect(onSelectedChange, "Only this page is dropped").toHaveBeenLastCalledWith(["3", "4", "5"]);
	await user.click(press("Clear"));
	expect(onSelectedChange).toHaveBeenLastCalledWith([]);
	expect(box("Pick this page"), "The bar left with its button").toHaveFocus();
});

it("keeps rows picked that a filter hides, and offers no more than the filter shows", async () => {
	const onSelectedChange = vi.fn();
	const props = { ...picking, defaultSelected: ["1"], onSelectedChange };
	const { update, user } = setup(props);
	expect(picked()).toEqual(["Pick 1"]);
	update({ ...props, rows: rows.slice(2) });
	expect(bar()).toHaveAccessibleName("1 picked");
	await user.click(box("Pick this page"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "3", "4", "5"]);
	expect(screen.queryByRole("button", { name: /Pick all/u })).not.toBeInTheDocument();
	update({ ...props, rows: [] });
	expect(screen.getByRole("checkbox")).toBeDisabled();
	expect(screen.getByRole("checkbox")).not.toBeChecked();
});

it("adds the rows of every page to a picked one that a filter hides", async () => {
	const onSelectedChange = vi.fn();
	const { user } = setup({ ...picking, defaultSelected: ["1"], onSelectedChange, pageSize: 2, rows: rows.slice(2) });
	await user.click(box("Pick this page"));
	await user.click(press("Pick all 3"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "3", "4", "5"]);
});

it("keeps the focus in the grid when the bar leaves and no row is left to pick", async () => {
	const { container, update, user } = setup({ ...picking, defaultSelected: ["1"] });
	const spoken = () => container.querySelector(".baui-sr[aria-live=polite]");
	update({ ...picking, empty: <p>Nothing found</p>, rows: [] });
	expect(screen.queryByRole("table")).not.toBeInTheDocument();
	await user.click(press("Clear"));
	expect(spoken()).toHaveFocus();
	update({ ...picking, rows });
	await user.click(box("Pick 1"));
	await user.click(press("Clear"));
	expect(box("Pick this page"), "The new checkbox, not the one from before").toHaveFocus();
	await user.click(box("Pick 1"));
	press("Clear").focus();
	update({ ...picking, rows: [], selected: [] });
	expect(spoken(), "The checkbox is off without rows").toHaveFocus();
});

it("moves the focus once, only when the bar leaves with it, and without scrolling", async () => {
	const { update, user } = setup({ ...picking, defaultSelected: ["1"] });
	expect(document.body, "At the start").toHaveFocus();
	const focus = vi.spyOn(box("Pick this page"), "focus");
	await user.click(press("Clear"));
	expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
	box("Pick 2").focus();
	update({ ...picking, rows: [...rows] });
	expect(box("Pick 2"), "After the next change").toHaveFocus();
});

it("keeps rows picked while others load", () => {
	const { update } = setup({ ...picking, defaultSelected: ["2"] });
	update({ ...picking, "aria-busy": true });
	expect(picked()).toEqual(["Pick 2"]);
	update({ ...picking, "aria-busy": true, rows: [] });
	expect(bar()).toHaveAccessibleName("1 picked");
	update({ ...picking, rows: [...rows] });
	expect(picked()).toEqual(["Pick 2"]);
});

it("knows all rows itself without a server", async () => {
	const onSelectedChange = vi.fn();
	const { user } = setup({ ...picking, defaultSelected: "all", onSelectedChange, pageSize: 2 });
	expect(bar()).toHaveAccessibleName("5 picked");
	expect(screen.queryByRole("button", { name: /Pick all/u })).not.toBeInTheDocument();
	await user.click(box("Pick 2"));
	expect(onSelectedChange).toHaveBeenLastCalledWith(["1", "3", "4", "5"]);
});

it("picks all rows of a server without knowing them", async () => {
	const onSelectedChange = vi.fn<(selected: readonly string[] | "all") => void>();
	const props = { ...picking, onPageChange: vi.fn(), onSelectedChange, pageSize: 5 };
	const { update, user } = setup({ ...props, server: { total: 12 } });
	await user.click(box("Pick this page"));
	await user.click(press("Pick all 12"));
	expect(onSelectedChange).toHaveBeenLastCalledWith("all");
	expect(bar()).toHaveAccessibleName("12 picked");
	expect(picked()).toHaveLength(6);
	expect(screen.queryByRole("button", { name: /Pick all/u })).not.toBeInTheDocument();
	update({ ...props, server: { hasNext: true } });
	expect(bar(), "The server does not count").toHaveAccessibleName("All picked");
	await user.click(box("Pick 2"));
	expect(onSelectedChange, "Without a list only the rest of the page stays").toHaveBeenLastCalledWith([
		"1",
		"3",
		"4",
		"5",
	]);
});

it.each([
	["another page follows", { hasNext: true }, 1, true],
	["an earlier page exists", {}, 2, true],
	["this is the only page", {}, 1, false],
	["the total fits on one page", { total: 5 }, 1, false],
	["the total needs two pages", { total: 6 }, 1, true],
])("offers all rows of a server when %s: %#", (_, server, page, offered) => {
	setup({ ...picking, onPageChange: vi.fn(), page, pageSize: 5, selected: ["1", "2", "3", "4", "5"], server });
	expect(screen.queryAllByRole("button", { name: /Pick all/u })).toHaveLength(offered ? 1 : 0);
});

it("names a row by its header, by the app or by its id", () => {
	const { update } = setup(picking);
	expect(box("Pick 1")).toBeVisible();
	update({ ...picking, rowName: ({ name }: Item) => name });
	expect(box("Pick Lamp")).toBeVisible();
	update({ ...picking, columns: [{ id: "name", header: "Name", value: ({ name }) => name }] });
	expect(box("Pick 3")).toBeVisible();
	const columns = [
		{ id: "id", header: "Item", rowHeader: false, value: ({ id }: Item) => id },
		{ id: "name", header: "Name", rowHeader: true, value: ({ name }: Item) => name },
	];
	update({ ...picking, columns, rows: rows.slice(2, 3) });
	expect(box("Pick Lamp")).toBeVisible();
	expect(box("Pick this page"), "One row is enough").toBeEnabled();
});
