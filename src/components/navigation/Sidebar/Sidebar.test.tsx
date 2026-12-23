import { fireEvent, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { type ComponentProps, createRef } from "react";
import { expect, test, vi } from "vitest";

import SidebarGroup from "@/components/navigation/SidebarGroup";
import SidebarLink from "@/components/navigation/SidebarLink";

import Sidebar from "./Sidebar";

const names = { "aria-label": "Store", closeLabel: "Close menu", menuLabel: "Menu" };
const items = (
	<>
		<SidebarLink href="#home">Home</SidebarLink>
		<SidebarGroup label="Orders">
			<SidebarLink href="#returns">Returns</SidebarLink>
		</SidebarGroup>
	</>
);
const sidebar = (props: Partial<ComponentProps<typeof Sidebar>>) => (
	<Sidebar {...names} {...props}>
		{items}
	</Sidebar>
);

// jsdom hides every popover, the panel included, so queries inside it include hidden elements.
const hidden = { hidden: true } as const;
// The first menu button opens the drawer on phones. The second, inside the panel, shows and hides the labels.
const toggle = () => {
	const [, button] = screen.getAllByRole("button", { ...hidden, name: "Menu" });
	if (!button) {
		throw new Error("Missing menu toggle");
	}
	return button;
};
const panel = () => screen.getAllByRole("list", hidden)[0]?.closest("[popover]");
const group = () => screen.getByText("Orders").closest("details");

// jsdom has no popovers, so the panel gets the state and the method that browsers give it.
const drawer = (state: "open" | "closed") => {
	const element = panel();
	if (!element) {
		throw new Error("Missing panel");
	}
	const matches = element.matches.bind(element);
	return Object.assign(element, {
		hidePopover: vi.fn(),
		matches: (selector: string) => (selector === ":popover-open" ? state === "open" : matches(selector)),
	});
};

test("a named landmark holds the menu buttons, the brand, the list and the footer", () => {
	const ref = createRef<HTMLElement>();
	render(
		<Sidebar {...names} ref={ref} brand={<b>Brand</b>} className="admin" data-theme="dark" footer={<i>Account</i>}>
			{items}
		</Sidebar>,
	);
	const nav = screen.getByRole("navigation", { name: "Store" });
	expect(ref.current).toBe(nav);
	expect(nav).toHaveClass("baui-sidebar", "admin");
	expect(nav).toHaveAttribute("data-theme", "dark");
	expect(nav).toHaveAttribute("data-collapsed", "false");
	const [open, menu] = screen.getAllByRole("button", { ...hidden, name: "Menu" });
	const close = screen.getByRole("button", { ...hidden, name: "Close menu" });
	const list = within(nav).getAllByRole("list", hidden)[0];
	const surface = panel();
	expect(surface).toHaveAttribute("popover", "auto");
	expect(surface).toHaveClass("baui-sidebar-panel");
	expect(open).toHaveClass("baui-sidebar-open");
	expect(open).toHaveAttribute("popovertarget", surface?.id);
	expect(close).toHaveAttribute("popovertarget", surface?.id);
	expect(close).toHaveAttribute("popovertargetaction", "hide");
	expect(menu).toHaveClass("baui-sidebar-toggle");
	expect(menu).toHaveAttribute("aria-expanded", "true");
	expect(menu).toHaveAttribute("aria-controls", list?.id);
	expect(list).toHaveClass("baui-sidebar-list");
	expect(screen.getByText("Brand").parentElement).toHaveClass("baui-sidebar-brand");
	expect(screen.getByText("Account").parentElement).toHaveClass("baui-sidebar-footer");
});

test("empty brand and footer slots render nothing", () => {
	const { container } = render(
		<Sidebar {...names} brand="" footer={false}>
			{items}
		</Sidebar>,
	);
	expect(container.querySelector(".baui-sidebar-brand, .baui-sidebar-footer")).toBeNull();
});

test("the menu button shows and hides the labels and reports each change", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(
		<Sidebar {...names} onCollapsedChange={change}>
			{items}
		</Sidebar>,
	);
	const nav = screen.getByRole("navigation");
	await user.click(toggle());
	expect(toggle()).toHaveAttribute("aria-expanded", "false");
	expect(nav).toHaveAttribute("data-collapsed", "true");
	expect(change).toHaveBeenLastCalledWith(true);
	await user.click(toggle());
	expect(nav).toHaveAttribute("data-collapsed", "false");
	expect(change).toHaveBeenLastCalledWith(false);
});

test("a controlled sidebar follows its prop and a default only sets the start", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const { rerender } = render(sidebar({ collapsed: false, onCollapsedChange: change }));
	await user.click(toggle());
	expect(change).toHaveBeenCalledWith(true);
	expect(toggle()).toHaveAttribute("aria-expanded", "true");
	rerender(sidebar({ collapsed: true, onCollapsedChange: change }));
	expect(toggle()).toHaveAttribute("aria-expanded", "false");
	rerender(sidebar({ defaultCollapsed: true }));
	expect(toggle()).toHaveAttribute("aria-expanded", "false");
});

test("an automatic rail has a menu button for each state, and the pressed one stays with the focus", async () => {
	const user = userEvent.setup();
	for (const [index, collapsed] of [true, false].entries()) {
		const change = vi.fn();
		const { unmount } = render(sidebar({ defaultCollapsed: "auto", onCollapsedChange: change }));
		expect(screen.getByRole("navigation")).toHaveAttribute("data-collapsed", "auto");
		const pressed = screen.getAllByRole("button", { ...hidden, name: "Menu" })[index + 1];
		await user.click(pressed ?? document.body);
		expect(change).toHaveBeenCalledExactlyOnceWith(collapsed);
		expect(screen.getAllByRole("button", { ...hidden, name: "Menu" })).toHaveLength(2);
		expect(toggle()).toBe(pressed);
		expect(pressed).toHaveAttribute("aria-expanded", String(!collapsed));
		await user.click(toggle());
		expect(toggle()).toBe(pressed);
		unmount();
	}
});

test("a controlled automatic rail reports the change and waits for the prop", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	const { rerender } = render(sidebar({ collapsed: "auto", onCollapsedChange: change }));
	await user.click(screen.getByText("Orders"));
	expect(change).toHaveBeenCalledExactlyOnceWith(false);
	expect(group()).toHaveAttribute("open");
	expect(screen.getByRole("navigation")).toHaveAttribute("data-collapsed", "auto");
	rerender(sidebar({ collapsed: false, onCollapsedChange: change }));
	expect(screen.getByRole("navigation")).toHaveAttribute("data-collapsed", "false");
	expect(screen.getAllByRole("button", { ...hidden, name: "Menu" })).toHaveLength(2);
});

// The styles hide the menu button that reports a rail. With "auto" that means the labels already show, as from 76rem.
// Otherwise an app hid the button, and the group still has to show the labels.
test("a group asks for the labels only while the rail shows, with or without a menu button", async () => {
	const user = userEvent.setup();
	const styles = '.baui-sidebar-toggle[aria-expanded="false"] { display: none }';
	for (const [defaultCollapsed, changes] of [
		["auto", []],
		[true, [[false]]],
	] as const) {
		const change = vi.fn();
		const { unmount } = render(
			sidebar({ defaultCollapsed, footer: <style>{styles}</style>, onCollapsedChange: change }),
		);
		await user.click(screen.getByText("Orders"));
		expect(group()).toHaveAttribute("open");
		expect(change.mock.calls).toEqual(changes);
		unmount();
	}
});

test("in the icon rail a group shows the labels and opens, elsewhere it only toggles", async () => {
	const user = userEvent.setup();
	const change = vi.fn();
	render(
		<Sidebar {...names} defaultCollapsed onCollapsedChange={change}>
			{items}
		</Sidebar>,
	);
	await user.click(screen.getByText("Home"));
	expect(change).not.toHaveBeenCalled();
	await user.click(screen.getByText("Orders"));
	expect(group()).toHaveAttribute("open");
	expect(toggle()).toHaveAttribute("aria-expanded", "true");
	expect(change).toHaveBeenCalledExactlyOnceWith(false);
	await user.click(screen.getByText("Orders"));
	expect(group()).not.toHaveAttribute("open");
	expect(change).toHaveBeenCalledOnce();
});

test("without popover support a group in the rail still shows the labels", async () => {
	const user = userEvent.setup();
	render(sidebar({ defaultCollapsed: true }));
	const element = panel();
	const matches = element?.matches.bind(element);
	Object.assign(element ?? {}, {
		matches: (selector: string) => {
			if (selector === ":popover-open") {
				throw new SyntaxError("Unknown pseudo-class");
			}
			return matches?.(selector);
		},
	});
	await user.click(screen.getByText("Orders"));
	expect(toggle()).toHaveAttribute("aria-expanded", "true");
});

// React passes every group's toggle event up to the panel, and browsers give it a new state too.
test("a group opening beside the page leaves the rail free to show the labels", async () => {
	const user = userEvent.setup();
	render(<Sidebar {...names}>{items}</Sidebar>);
	fireEvent(screen.getByRole("group", hidden), Object.assign(new Event("toggle"), { newState: "open" }));
	await user.click(toggle());
	await user.click(screen.getByText("Orders"));
	expect(toggle()).toHaveAttribute("aria-expanded", "true");
});

test("in the open drawer a link or focus leaving it closes the drawer", async () => {
	const user = userEvent.setup();
	render(
		<>
			<Sidebar {...names} defaultCollapsed>
				{items}
			</Sidebar>
			<button type="button">Page</button>
		</>,
	);
	const open = drawer("open");
	await user.click(screen.getByText("Orders"));
	expect(group()).toHaveAttribute("open");
	expect(toggle()).toHaveAttribute("aria-expanded", "false");
	expect(open.hidePopover).not.toHaveBeenCalled();
	fireEvent.blur(screen.getByRole("link", { ...hidden, name: "Home" }), {
		relatedTarget: screen.getByText("Returns"),
	});
	fireEvent.blur(screen.getByRole("link", { ...hidden, name: "Home" }), { relatedTarget: null });
	expect(open.hidePopover).not.toHaveBeenCalled();
	await user.click(screen.getByText("Returns"));
	expect(open.hidePopover).toHaveBeenCalledOnce();
	fireEvent.blur(screen.getByRole("link", { ...hidden, name: "Home" }), { relatedTarget: screen.getByText("Page") });
	expect(open.hidePopover).toHaveBeenCalledTimes(2);
	const closed = drawer("closed");
	await user.click(screen.getByText("Returns"));
	fireEvent.blur(screen.getByRole("link", { ...hidden, name: "Home" }), { relatedTarget: screen.getByText("Page") });
	expect(closed.hidePopover).not.toHaveBeenCalled();
});
