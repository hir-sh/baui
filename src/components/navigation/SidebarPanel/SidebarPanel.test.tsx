import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import Sidebar from "@/components/navigation/Sidebar";
import SidebarGroup from "@/components/navigation/SidebarGroup";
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
	// The button that hides the labels brings its tip, "Menu".
	expect(panel?.textContent).toBe("BrandBellMenuSearchHomeStatusSettings");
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

it("closes the drawer for a link that leaves the page, also through the icon of a web component", async () => {
	const user = userEvent.setup();
	const hidePopover = vi.fn();
	render(
		<Sidebar aria-label="Store" closeLabel="Close menu" menuLabel="Menu">
			<SidebarLink href="#home" icon={<span data-testid="icon" />}>
				Home
			</SidebarLink>
			<SidebarLink href="#help" target="_blank">
				Help
			</SidebarLink>
		</Sidebar>,
	);
	const panel = screen.getByText("Home").closest("[popover]") ?? document.body;
	const matches = panel.matches.bind(panel);
	Object.assign(panel, { hidePopover, matches: (query: string) => query === ":popover-open" || matches(query) });
	const glyph = document.createElement("i");
	screen.getByTestId("icon").attachShadow({ mode: "open" }).append(glyph);
	await user.click(screen.getByText("Help"));
	await user.keyboard("{Control>}");
	await user.click(screen.getByText("Home"));
	await user.keyboard("{/Control}");
	expect(hidePopover).not.toHaveBeenCalled();
	await user.click(glyph);
	expect(hidePopover).toHaveBeenCalledOnce();
});

it("leaves the labels to a page that sets them without a handler, and a group shows them over the page", async () => {
	const user = userEvent.setup();
	for (const collapsed of [true, false, "auto"] as const) {
		const { unmount } = render(
			<Sidebar aria-label="Store" closeLabel="Close menu" collapsed={collapsed} menuLabel="Menu">
				<SidebarGroup label="Orders">
					<SidebarLink href="#returns">Returns</SidebarLink>
				</SidebarGroup>
			</Sidebar>,
		);
		const nav = screen.getByRole("navigation");
		const showPopover = vi.fn();
		Object.assign(nav.querySelector("[popover]") ?? {}, { showPopover });
		// Only the button that opens the drawer on phones is left.
		expect(screen.getAllByRole("button", { hidden: true, name: "Menu" })).toHaveLength(1);
		await user.click(screen.getByText("Orders"));
		expect(screen.getByText("Orders").closest("details")).toHaveAttribute("open");
		expect(showPopover).toHaveBeenCalledTimes(collapsed === true ? 1 : 0);
		expect(nav).toHaveAttribute("data-collapsed", String(collapsed));
		unmount();
	}
});
