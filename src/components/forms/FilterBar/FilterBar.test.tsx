import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef, useState } from "react";
import { expect, it, vi } from "vitest";

import FilterBar from "./FilterBar";

it("keeps disabled filters out of submitted form data", () => {
	const filters = createRef<HTMLFieldSetElement>();
	render(
		<form aria-label="Search">
			<FilterBar ref={filters} className="recent" disabled>
				<legend>By status</legend>
				<label>
					Pending
					<input name="pending" type="checkbox" defaultChecked />
				</label>
			</FilterBar>
		</form>,
	);
	expect(screen.getByRole("group", { name: "By status" })).toBe(filters.current);
	expect(filters.current).toHaveClass("baui-filters", "recent");
	expect(screen.getByRole("checkbox")).toBeDisabled();
	expect(new FormData(screen.getByRole<HTMLFormElement>("form")).has("pending")).toBe(false);
	expect(screen.queryByRole("list")).toBeNull();
});

const applied = [
	{ id: "status", label: "Status: Late", removeLabel: "Status: Late, remove" },
	{ id: "region", label: "Region: North", removeLabel: "Region: North, remove" },
	{ id: "store", label: "Store: Berlin", removeLabel: "Store: Berlin, remove" },
];

const Orders = ({ onClear }: { onClear?: () => void }) => {
	const [filters, setFilters] = useState(applied);
	return (
		<FilterBar
			aria-label="Order filters"
			clearLabel="Clear all"
			filters={filters}
			filtersLabel="Active filters"
			onClear={() => {
				onClear?.();
				setFilters([]);
			}}
			onRemove={(id) => {
				setFilters(filters.filter((filter) => filter.id !== id));
			}}
		>
			<input aria-label="Saved view" disabled />
			<label>
				Search
				<input type="search" />
			</label>
		</FilterBar>
	);
};

it("removes chips and moves focus to the next chip, the previous one, then the first control", async () => {
	const user = userEvent.setup();
	render(<Orders />);
	const list = screen.getByRole("list", { name: "Active filters" });
	expect(within(list).getAllByRole("listitem")).toHaveLength(3);
	await user.click(screen.getByRole("button", { name: "Region: North, remove" }));
	expect(screen.getByRole("button", { name: "Store: Berlin, remove" })).toHaveFocus();
	await user.keyboard("{Enter}");
	expect(screen.getByRole("button", { name: "Status: Late, remove" })).toHaveFocus();
	expect(within(list).getAllByRole("listitem")).toHaveLength(1);
	await user.keyboard(" ");
	expect(screen.getByRole("searchbox", { name: "Search" })).toHaveFocus();
	expect(screen.queryByRole("list")).toBeNull();
	expect(screen.queryByRole("button")).toBeNull();
});

it("clears every filter and returns focus to the first control", async () => {
	const user = userEvent.setup();
	const handleClear = vi.fn();
	render(<Orders onClear={handleClear} />);
	const clear = screen.getByRole("button", { name: "Clear all" });
	expect(clear).toHaveAttribute("data-variant", "quiet");
	expect(clear).toHaveAttribute("type", "button");
	await user.click(clear);
	expect(handleClear).toHaveBeenCalledOnce();
	expect(screen.getByRole("searchbox")).toHaveFocus();
	expect(screen.queryByRole("list")).toBeNull();
});

it("links each chip and clear all to filtered results for pages without scripts", () => {
	render(
		<FilterBar
			clearHref="?"
			clearLabel="Show all orders"
			filters={[{ id: "late", label: "Late", removeLabel: "Late, remove", href: "?region=north" }]}
		>
			<legend>Orders</legend>
		</FilterBar>,
	);
	expect(screen.getByRole("link", { name: "Late, remove" })).toHaveAttribute("href", "?region=north");
	expect(screen.getByRole("link", { name: "Show all orders" })).toHaveAttribute("href", "?");
	// Without onClear the link loads the unfiltered page.
	expect(fireEvent.click(screen.getByRole("link", { name: "Show all orders" }))).toBe(true);
	expect(screen.getByRole("list")).not.toHaveAccessibleName();
	expect(screen.queryByRole("button")).toBeNull();
});

it("leaves focus on a chip without onRemove or href", async () => {
	const user = userEvent.setup();
	render(<FilterBar filters={[{ id: "late", label: "Late", removeLabel: "Late, remove" }]} />);
	const chip = screen.getByRole("button", { name: "Late, remove" });
	await user.click(chip);
	expect(chip).toHaveFocus();
	expect(screen.getAllByRole("button")).toEqual([chip]);
});

it("lets scripts handle plain clicks on linked chips and clear all", () => {
	const handleRemove = vi.fn();
	const handleClear = vi.fn();
	render(
		<FilterBar
			clearHref="#all"
			clearLabel="Clear all"
			filters={[{ id: "late", label: "Late", removeLabel: "Late, remove", href: "#on-time" }]}
			onClear={handleClear}
			onRemove={handleRemove}
		/>,
	);
	const chip = screen.getByRole("link", { name: "Late, remove" });
	const clear = screen.getByRole("link", { name: "Clear all" });
	for (const init of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
		expect(fireEvent.click(chip, init)).toBe(true);
	}
	expect(handleRemove).not.toHaveBeenCalled();
	expect(fireEvent.click(chip)).toBe(false);
	expect(handleRemove).toHaveBeenCalledExactlyOnceWith("late");
	clear.focus();
	expect(fireEvent.click(clear)).toBe(false);
	expect(handleClear).toHaveBeenCalledOnce();
	expect(clear).toHaveFocus();
	const { container } = render(
		<FilterBar filters={[{ id: "north", label: "North", removeLabel: "North, remove", href: "#regions" }]} />,
	);
	expect(fireEvent.click(within(container).getByRole("link"))).toBe(true);
});

it("removes with any click on a chip button, since only links open new tabs", () => {
	render(<Orders />);
	fireEvent.click(screen.getByRole("button", { name: "Region: North, remove" }), { shiftKey: true });
	expect(screen.queryByRole("button", { name: "Region: North, remove" })).toBeNull();
	expect(screen.getByRole("button", { name: "Store: Berlin, remove" })).toHaveFocus();
});
