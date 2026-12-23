import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it } from "vitest";

import Sidebar from "@/components/navigation/Sidebar";
import SidebarLink from "@/components/navigation/SidebarLink";

const view = (props: Partial<ComponentProps<typeof Sidebar>>) => {
	render(
		<Sidebar aria-label="Store" closeLabel="Close menu" menuLabel="Menu" {...props}>
			<SidebarLink href="#home">Home</SidebarLink>
		</Sidebar>,
	);
	const nav = screen.getByRole("navigation");
	return { nav, panel: nav.querySelector("[popover]") };
};

it("holds the brand, its buttons, the search, the links, the footer and the pinned links in reading order", () => {
	const { nav, panel } = view({
		actions: <b>Bell</b>,
		brand: <b>Brand</b>,
		footer: <b>Status</b>,
		pinned: <SidebarLink href="#settings">Settings</SidebarLink>,
		search: <b>Search</b>,
	});
	expect(panel?.textContent).toBe("BrandBellSearchHomeStatusSettings");
	expect(screen.getByText("Settings").closest("ul")).toHaveClass("baui-sidebar-pinned");
	expect(nav).not.toHaveAttribute("data-variant");
});

it("adds no wrapper for an empty slot and takes a look of its own", () => {
	const { nav, panel } = view({ actions: null, footer: false, pinned: false, search: "", variant: "floating" });
	expect(Array.from(panel?.children ?? [], (part) => part.className)).toEqual([
		"baui-sidebar-head",
		"baui-sidebar-list baui-scroll-fade",
	]);
	expect(panel?.querySelector(".baui-sidebar-actions")).toBeNull();
	expect(nav).toHaveAttribute("data-variant", "floating");
});
