import { fireEvent, render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import Tabs from "./Tabs";

const items = [
	{ id: "items", label: "Items", panel: "Two totes" },
	{ id: "returns", label: "Returns", panel: "No returns", disabled: true },
	{ id: "shipping", label: "Shipping", panel: "Due Friday" },
	{ id: "history", label: "History", panel: "Paid on Monday" },
];

const tab = (name: string) => screen.getByRole("tab", { name });
const shown = () => screen.getByRole("tabpanel");

it("links each tab to its panel and shows only the first enabled panel", () => {
	const ref = createRef<HTMLDivElement>();
	render(<Tabs ref={ref} aria-label="Order" className="order" data-kind="detail" items={items} />);
	expect(ref.current).toHaveClass("baui-tabs", "order");
	expect(ref.current).toHaveAttribute("data-kind", "detail");
	expect(ref.current).not.toHaveAttribute("aria-label");
	expect(screen.getByRole("tablist", { name: "Order" })).toBeInTheDocument();
	const panels = screen.getAllByRole("tabpanel", { hidden: true });
	expect(panels).toHaveLength(4);
	for (const [index, item] of items.entries()) {
		const control = tab(item.label);
		const panel = panels[index];
		expect(control).toHaveAttribute("type", "button");
		expect(control).toHaveAttribute("aria-controls", panel?.id);
		expect(panel).toHaveAttribute("aria-labelledby", control.id);
		expect(panel).toHaveAttribute("tabindex", "0");
	}
	expect(new Set(panels.map((panel) => panel.id)).size).toBe(4);
	expect(tab("Items")).toHaveAttribute("aria-selected", "true");
	expect(tab("Items")).toHaveAttribute("tabindex", "0");
	expect(tab("Shipping")).toHaveAttribute("aria-selected", "false");
	expect(tab("Shipping")).toHaveAttribute("tabindex", "-1");
	expect(tab("Returns")).toBeDisabled();
	expect(shown()).toHaveTextContent("Two totes");
	expect(shown()).toHaveAccessibleName("Items");
});

it("selects on click and reports the item id", async () => {
	const user = userEvent.setup();
	const onValueChange = vi.fn();
	render(<Tabs aria-label="Order" aria-labelledby="title" items={items} onValueChange={onValueChange} />);
	expect(screen.getByRole("tablist")).toHaveAttribute("aria-labelledby", "title");
	await user.click(tab("History"));
	expect(onValueChange).toHaveBeenCalledWith("history");
	expect(tab("History")).toHaveAttribute("aria-selected", "true");
	expect(tab("History")).toHaveAttribute("tabindex", "0");
	expect(tab("Items")).toHaveAttribute("tabindex", "-1");
	expect(shown()).toHaveTextContent("Paid on Monday");
});

it("moves with arrows, Home and End, skips disabled tabs and wraps", async () => {
	const user = userEvent.setup();
	render(<Tabs aria-label="Order" items={items} />);
	await user.tab();
	expect(tab("Items")).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	expect(tab("Shipping")).toHaveFocus();
	expect(shown()).toHaveTextContent("Due Friday");
	await user.keyboard("{ArrowRight}{ArrowRight}");
	expect(tab("Items")).toHaveFocus();
	await user.keyboard("{ArrowLeft}");
	expect(tab("History")).toHaveFocus();
	expect(shown()).toHaveTextContent("Paid on Monday");
	await user.keyboard("{Home}");
	expect(tab("Items")).toHaveFocus();
	expect(fireEvent.keyDown(tab("Items"), { key: "End" })).toBe(false);
	expect(tab("History")).toHaveFocus();
	await user.keyboard("{ArrowUp}a");
	expect(tab("History")).toHaveFocus();
	// Browser and system shortcuts keep their meaning.
	for (const modifier of ["altKey", "ctrlKey", "metaKey"]) {
		expect(fireEvent.keyDown(tab("History"), { key: "ArrowRight", [modifier]: true })).toBe(true);
		expect(tab("History")).toHaveFocus();
	}
	await user.tab();
	expect(shown()).toHaveFocus();
});

it("mirrors arrow keys in right-to-left text", async () => {
	const user = userEvent.setup();
	render(
		<div dir="rtl">
			<Tabs aria-label="Order" items={items} />
		</div>,
	);
	await user.tab();
	await user.keyboard("{ArrowLeft}");
	expect(tab("Shipping")).toHaveFocus();
	expect(tab("Shipping")).toHaveAttribute("aria-selected", "true");
	await user.keyboard("{ArrowRight}");
	expect(tab("Items")).toHaveFocus();
});

it("waits for Enter in manual activation", async () => {
	const user = userEvent.setup();
	render(<Tabs activation="manual" aria-label="Order" items={items} />);
	await user.tab();
	await user.keyboard("{ArrowRight}");
	expect(tab("Shipping")).toHaveFocus();
	expect(shown()).toHaveTextContent("Two totes");
	await user.keyboard("{Enter}");
	expect(shown()).toHaveTextContent("Due Friday");
});

it("follows a controlled value and falls back from unavailable ones", async () => {
	const user = userEvent.setup();
	const onValueChange = vi.fn();
	const { rerender } = render(
		<Tabs aria-label="Order" items={items} value="shipping" onValueChange={onValueChange} />,
	);
	expect(shown()).toHaveTextContent("Due Friday");
	await user.click(tab("History"));
	expect(onValueChange).toHaveBeenCalledWith("history");
	expect(shown()).toHaveTextContent("Due Friday");
	rerender(<Tabs aria-label="Order" items={items} value="returns" />);
	expect(shown()).toHaveTextContent("Two totes");
	rerender(<Tabs key="fresh" aria-label="Order" defaultValue="history" items={items} />);
	expect(shown()).toHaveTextContent("Paid on Monday");
});

it("scrolls the chosen tab to the middle of a row that doesn't fit, and leaves the page alone", async () => {
	const user = userEvent.setup();
	const box = (left: number, width: number) => () => new DOMRect(left, 0, width, 40);
	render(<Tabs aria-label="Order" items={items} />);
	const list = screen.getByRole("tablist");
	list.getBoundingClientRect = box(20, 200);
	tab("History").getBoundingClientRect = box(260, 80);
	await user.click(tab("History"));
	expect(list.scrollLeft).toBe(180);
	expect(document.documentElement.scrollLeft).toBe(0);
});

it("renders no panel when every tab is disabled", () => {
	render(<Tabs aria-label="Order" items={[{ id: "only", label: "Only", panel: "Hidden", disabled: true }]} />);
	expect(screen.queryByRole("tabpanel")).not.toBeInTheDocument();
	expect(tab("Only")).toHaveAttribute("tabindex", "-1");
});
