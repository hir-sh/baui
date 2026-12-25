import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import MenuItem from "@/components/actions/MenuItem";

import MenuGroup from "./MenuGroup";

const hidePopover = vi.fn();

beforeEach(() => {
	// jsdom has no popover API. Browser specs cover closing and focus return.
	hidePopover.mockClear();
	HTMLElement.prototype.hidePopover = hidePopover;
});

const options = [
	{ label: "Newest first", value: "new" },
	{ label: "Price", value: "price" },
	{ disabled: true, label: "Stock", value: "stock" },
];

const radio = (name: string) => screen.getByRole("menuitemradio", { name });

it("names a group of items by its heading and keeps native props", () => {
	const ref = createRef<HTMLFieldSetElement>();
	const { rerender } = render(
		<MenuGroup ref={ref} className="part" id="order" label="This order">
			<MenuItem>Edit</MenuItem>
		</MenuGroup>,
	);
	const group = screen.getByRole("group", { name: "This order" });
	expect(group).toBe(ref.current);
	expect(group).toHaveClass("baui-menu-group", "part");
	expect(group).toHaveAttribute("id", "order");
	expect(group).toContainElement(screen.getByRole("menuitem", { name: "Edit" }));
	rerender(<MenuGroup aria-label="This order" />);
	expect(screen.getByRole("group", { name: "This order" })).toBeEmptyDOMElement();
});

it("keeps one choice of its own and reports only a new one", async () => {
	const user = userEvent.setup();
	const onValueChange = vi.fn();
	render(<MenuGroup defaultValue="new" label="Sort by" options={options} onValueChange={onValueChange} />);
	expect(radio("Newest first")).toBeChecked();
	expect(radio("Price")).not.toBeChecked();
	expect(radio("Stock")).toBeDisabled();
	await user.click(radio("Newest first"));
	expect(onValueChange).not.toHaveBeenCalled();
	await user.click(radio("Price"));
	expect(onValueChange).toHaveBeenCalledExactlyOnceWith("price");
	expect(radio("Price")).toBeChecked();
	expect(radio("Newest first")).not.toBeChecked();
});

it("starts without a choice and follows a value that the caller controls", async () => {
	const user = userEvent.setup();
	const { rerender } = render(<MenuGroup label="Sort by" options={options} />);
	expect(screen.queryByRole("menuitemradio", { checked: true })).toBeNull();
	rerender(<MenuGroup label="Sort by" options={options} value="new" />);
	await user.click(radio("Price"));
	expect(radio("Newest first")).toBeChecked();
	rerender(<MenuGroup label="Sort by" options={options} value="price" />);
	expect(radio("Price")).toBeChecked();
});

it("closes the menu after a choice", async () => {
	const user = userEvent.setup();
	const { container } = render(<MenuGroup label="Sort by" options={options} />);
	container.setAttribute("popover", "auto");
	container.style.display = "block";
	await user.click(radio("Price"));
	expect(hidePopover).toHaveBeenCalledOnce();
});
