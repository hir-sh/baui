import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { createRef } from "react";
import { beforeEach, expect, it, vi } from "vitest";

import MenuLink from "./MenuLink";

const hidePopover = vi.fn();

beforeEach(() => {
	// jsdom has no popover API and cannot follow links. Browser specs cover both.
	hidePopover.mockClear();
	HTMLElement.prototype.hidePopover = hidePopover;
});

// A router cancels the click and changes the page in place.
const route = (event: { preventDefault: () => void }) => {
	event.preventDefault();
};

const link = (name: string) => screen.getByRole("menuitem", { hidden: true, name });

it("is a native link with the role of a menu item", () => {
	const ref = createRef<HTMLAnchorElement>();
	render(
		<MenuLink ref={ref} className="row" download="orders.csv" href="/orders.csv">
			Export
		</MenuLink>,
	);
	expect(link("Export")).toBe(ref.current);
	expect(ref.current?.tagName).toBe("A");
	expect(ref.current).toHaveClass("baui-menu-item", "row");
	expect(ref.current).toHaveAttribute("href", "/orders.csv");
	expect(ref.current).toHaveAttribute("download", "orders.csv");
	expect(ref.current).not.toHaveAttribute("target");
	expect(ref.current?.childElementCount).toBe(0);
});

it("closes the menu on a plain press, also with a router or a new tab, and stays open with a key held down", () => {
	const onClick = vi.fn(route);
	render(
		<div popover="auto">
			<MenuLink href="/orders" onClick={onClick}>
				Orders
			</MenuLink>
			<MenuLink href="/help" newTabLabel="(opens in a new tab)" onClick={route}>
				Help
			</MenuLink>
		</div>,
	);
	for (const key of ["altKey", "ctrlKey", "metaKey", "shiftKey"]) {
		fireEvent.click(link("Orders"), { [key]: true });
	}
	expect(hidePopover).not.toHaveBeenCalled();
	fireEvent.click(link("Orders"));
	expect(hidePopover).toHaveBeenCalledOnce();
	expect(onClick).toHaveBeenCalledBefore(hidePopover);
	expect(link("Help (opens in a new tab)")).toHaveAttribute("target", "_blank");
	fireEvent.click(link("Help (opens in a new tab)"));
	expect(hidePopover).toHaveBeenCalledTimes(2);
});

it("follows the link on Space, unless a key is held down or the caller handles it", () => {
	const onClick = vi.fn(route);
	const { rerender } = render(
		<MenuLink href="/orders" onClick={onClick}>
			Orders
		</MenuLink>,
	);
	const press = (init: object) => {
		const event = createEvent.keyDown(link("Orders"), init);
		fireEvent(link("Orders"), event);
		return event.defaultPrevented;
	};
	expect(press({ ctrlKey: true, key: " " })).toBe(false);
	expect(press({ key: "o" })).toBe(false);
	expect(onClick).not.toHaveBeenCalled();
	expect(press({ key: " " })).toBe(true);
	expect(onClick).toHaveBeenCalledOnce();
	rerender(
		<MenuLink href="/orders" onClick={onClick} onKeyDown={route}>
			Orders
		</MenuLink>,
	);
	press({ key: " " });
	expect(onClick).toHaveBeenCalledOnce();
});

it("shows a shortcut that only aria-keyshortcuts announces", () => {
	render(
		<MenuLink aria-keyshortcuts="Control+," href="/settings" shortcut="Ctrl ,">
			Settings
		</MenuLink>,
	);
	expect(link("Settings")).toHaveAttribute("aria-keyshortcuts", "Control+,");
	expect(screen.getByText("Ctrl ,").parentElement).toHaveAttribute("aria-hidden", "true");
});
