import { act, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

import Tree from "./Tree";

const items = [
	{
		id: "bags",
		label: "Bags",
		children: [
			{ id: "totes", label: "Totes" },
			{ id: "travel", label: "Travel", children: [{ id: "duffels", label: "Duffels" }] },
		],
	},
	{ id: "wallets", label: "Wallets" },
	{ id: "gift", label: "Gift cards", disabled: true },
];
// Rows under a closed item are hidden, which also hides their names, so find rows by their text.
const item = (name: string) => {
	const row = screen.getByText(name).parentElement;
	if (row === null) {
		throw new Error(`No row for ${name}`);
	}
	return row;
};
const focus = (name: string) => {
	act(() => {
		item(name).focus();
	});
};
const shown = () => screen.queryAllByRole("treeitem").map((row) => row.textContent);
const press = (name: string, key: string, extra: object = {}) => fireEvent.keyDown(item(name), { key, ...extra });

it("lists every item as a row with its level and place, showing the open ones", () => {
	const ref = createRef<HTMLUListElement>();
	render(<Tree ref={ref} aria-label="Categories" className="shop" defaultExpanded={["bags"]} items={items} />);
	const tree = screen.getByRole("tree", { name: "Categories" });
	expect(tree).toBe(ref.current);
	expect(tree).toHaveClass("baui-tree", "shop");
	expect(shown()).toEqual(["Bags", "Totes", "Travel", "Wallets", "Gift cards"]);
	expect(item("Duffels")).not.toBeVisible();
	const travel = item("Travel");
	expect([
		travel.getAttribute("aria-level"),
		travel.getAttribute("aria-posinset"),
		travel.getAttribute("aria-setsize"),
	]).toEqual(["2", "2", "2"]);
	expect(travel.style.getPropertyValue("--baui-tree-level")).toBe("2");
	expect(item("Bags")).toHaveAttribute("aria-expanded", "true");
	expect(travel).toHaveAttribute("aria-expanded", "false");
	expect(item("Totes")).not.toHaveAttribute("aria-expanded");
	expect(item("Gift cards")).toHaveAttribute("aria-disabled", "true");
	expect(screen.getAllByRole("treeitem").map((row) => row.tabIndex)).toEqual([0, -1, -1, -1, -1]);
});

it("selects with a press and opens or closes branches", () => {
	const onValueChange = vi.fn();
	const onExpandedChange = vi.fn();
	render(
		<Tree
			aria-label="Categories"
			items={items}
			onExpandedChange={onExpandedChange}
			onValueChange={onValueChange}
		/>,
	);
	fireEvent.click(item("Bags"));
	expect(onExpandedChange).toHaveBeenLastCalledWith(["bags"]);
	expect(item("Bags")).toHaveAttribute("aria-selected", "true");
	fireEvent.click(item("Totes"));
	expect(onValueChange.mock.calls).toEqual([["bags"], ["totes"]]);
	expect(item("Totes")).toHaveAttribute("tabindex", "0");
	fireEvent.click(item("Gift cards"));
	expect(onValueChange).toHaveBeenCalledTimes(2);
	expect(item("Gift cards")).toHaveAttribute("aria-selected", "false");
	fireEvent.click(item("Bags"));
	expect(onExpandedChange).toHaveBeenLastCalledWith([]);
	expect(shown()).toEqual(["Bags", "Wallets", "Gift cards"]);
	expect(item("Bags")).toHaveAttribute("tabindex", "0");
});

it("moves through shown rows with the arrow keys, Home and End", () => {
	render(<Tree aria-label="Categories" defaultExpanded={["bags"]} items={items} />);
	focus("Bags");
	press("Bags", "ArrowDown");
	expect(item("Totes")).toHaveFocus();
	press("Totes", "End");
	expect(item("Gift cards")).toHaveFocus();
	expect(press("Gift cards", "ArrowDown")).toBe(true);
	press("Gift cards", "Home");
	expect(item("Bags")).toHaveFocus();
	expect(press("Bags", "ArrowUp")).toBe(true);
	press("Bags", "ArrowDown");
	press("Totes", "ArrowDown");
	press("Travel", "ArrowDown");
	expect(item("Wallets")).toHaveFocus();
	press("Wallets", "End");
	press("Gift cards", "ArrowUp");
	expect(item("Wallets")).toHaveFocus();
	expect(item("Wallets")).toHaveAttribute("tabindex", "0");
	expect(press("Wallets", "ArrowDown", { ctrlKey: true })).toBe(true);
	expect(press("Wallets", "a")).toBe(true);
	expect(item("Wallets")).toHaveFocus();
});

it("opens with Right, then reaches the first child, and closes with Left, then reaches the parent", () => {
	render(<Tree aria-label="Categories" items={items} />);
	focus("Bags");
	expect(press("Bags", "ArrowRight")).toBe(false);
	expect(item("Bags")).toHaveAttribute("aria-expanded", "true");
	press("Bags", "ArrowRight");
	expect(item("Totes")).toHaveFocus();
	expect(press("Totes", "ArrowRight")).toBe(true);
	press("Totes", "ArrowLeft");
	expect(item("Bags")).toHaveFocus();
	press("Bags", "ArrowLeft");
	expect(item("Bags")).toHaveAttribute("aria-expanded", "false");
	expect(press("Bags", "ArrowLeft")).toBe(true);
	expect(item("Bags")).toHaveFocus();
});

it("mirrors Left and Right in right-to-left text and presses with Enter or Space", () => {
	const onValueChange = vi.fn();
	render(
		<div dir="rtl">
			<Tree aria-label="الفئات" items={items} onValueChange={onValueChange} />
		</div>,
	);
	focus("Bags");
	press("Bags", "ArrowLeft");
	expect(item("Bags")).toHaveAttribute("aria-expanded", "true");
	press("Bags", "ArrowLeft");
	expect(item("Totes")).toHaveFocus();
	press("Totes", "Enter");
	press("Totes", "ArrowRight");
	expect(item("Bags")).toHaveFocus();
	press("Bags", " ");
	expect(onValueChange.mock.calls).toEqual([["totes"], ["bags"]]);
	expect(item("Bags")).toHaveAttribute("aria-expanded", "false");
});

it("follows value and expanded when controlled", () => {
	const view = (value: string | null, expanded: string[]) => (
		<Tree aria-label="Categories" expanded={expanded} items={items} value={value} />
	);
	const { rerender } = render(view("duffels", ["bags", "travel"]));
	expect(item("Duffels")).toHaveAttribute("aria-selected", "true");
	expect(item("Duffels")).toHaveAttribute("tabindex", "0");
	fireEvent.click(item("Wallets"));
	fireEvent.click(item("Bags"));
	expect(item("Duffels")).toHaveAttribute("aria-selected", "true");
	expect(item("Duffels")).toBeVisible();
	rerender(view(null, []));
	expect(screen.queryAllByRole("treeitem", { selected: true })).toEqual([]);
	expect(item("Bags")).toHaveAttribute("tabindex", "0");
	// The item last focused keeps the tab stop over a selection hidden in a closed branch.
	focus("Wallets");
	rerender(view("duffels", []));
	expect(item("Wallets")).toHaveAttribute("tabindex", "0");
});

it("moves focus to the nearest shown parent when a controlled close hides the focused row", () => {
	const view = (expanded: string[]) => <Tree aria-label="Categories" expanded={expanded} items={items} />;
	const { rerender } = render(view(["bags", "travel"]));
	focus("Duffels");
	rerender(view(["bags"]));
	expect(item("Travel")).toHaveFocus();
	rerender(view([]));
	expect(item("Bags")).toHaveFocus();
	expect(item("Bags")).toHaveAttribute("tabindex", "0");
	rerender(view(["bags"]));
	expect(item("Bags")).toHaveFocus();
});

it("reports open items in tree order and drops unknown ids", () => {
	const onExpandedChange = vi.fn();
	render(
		<Tree
			aria-label="Categories"
			defaultExpanded={["ghost", "travel"]}
			items={items}
			onExpandedChange={onExpandedChange}
		/>,
	);
	fireEvent.click(item("Bags"));
	expect(onExpandedChange).toHaveBeenLastCalledWith(["bags", "travel"]);
	fireEvent.click(item("Travel"));
	expect(onExpandedChange).toHaveBeenLastCalledWith(["bags"]);
});

it("jumps to the next shown item that starts with a typed letter", () => {
	render(<Tree aria-label="Categories" items={items} />);
	focus("Bags");
	expect(press("Bags", "W")).toBe(false);
	expect(item("Wallets")).toHaveFocus();
	press("Wallets", "g");
	expect(item("Gift cards")).toHaveFocus();
	press("Gift cards", "b");
	expect(item("Bags")).toHaveFocus();
	expect(press("Bags", "d")).toBe(true);
	expect(press("Bags", "b")).toBe(true);
});

it("matches only single characters, against text without its leading spaces", () => {
	render(
		<Tree
			aria-label="Files"
			items={[
				{ id: "alpha", label: "Alpha" },
				{ id: "delete", label: "Delete me" },
				{ id: "zebra", label: " Zebra" },
			]}
		/>,
	);
	focus("Alpha");
	expect(press("Alpha", "Delete")).toBe(true);
	expect(item("Alpha")).toHaveFocus();
	press("Alpha", "z");
	expect(item("Zebra")).toHaveFocus();
});

it("shows an icon per item and leaves keys from nested content alone", () => {
	render(
		<Tree
			aria-label="Files"
			items={[
				{
					id: "docs",
					label: "Docs",
					icon: <svg aria-hidden="true" data-testid="folder" />,
					children: [{ id: "a", label: "A" }],
				},
			]}
		/>,
	);
	expect(item("Docs").querySelectorAll(".baui-chevron, svg")).toHaveLength(2);
	expect(screen.getByTestId("folder").nextElementSibling).toHaveTextContent("Docs");
	expect(fireEvent.keyDown(screen.getByText("Docs"), { key: "ArrowRight" })).toBe(true);
	expect(item("Docs")).toHaveAttribute("aria-expanded", "false");
});

it("renders the open items and the selection in server markup", () => {
	const markup = renderToStaticMarkup(
		<Tree aria-label="Categories" defaultExpanded={["bags"]} defaultValue="totes" items={items} />,
	);
	expect(markup.match(/hidden=""/gu)).toHaveLength(1);
	expect(markup).toMatch(/aria-selected="true"[^>]*tabindex="0"[^>]*><span aria-hidden="true" class="baui-chevron/u);
});
