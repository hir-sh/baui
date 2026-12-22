import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { createRef } from "react";
import { expect, test, vi } from "vitest";

import SidebarLink from "@/components/navigation/SidebarLink";

import SidebarGroup from "./SidebarGroup";

test("a native disclosure names the section, lists its links and passes native props", async () => {
	const user = userEvent.setup();
	const ref = createRef<HTMLDetailsElement>();
	const toggle = vi.fn();
	render(
		<ul>
			<SidebarGroup
				ref={ref}
				className="sales"
				icon={<b>Orders icon</b>}
				label="Orders"
				name="sections"
				onToggle={toggle}
			>
				<SidebarLink href="#returns">Returns</SidebarLink>
			</SidebarGroup>
		</ul>,
	);
	const details = ref.current;
	expect(details?.tagName).toBe("DETAILS");
	expect(details).toHaveClass("baui-sidebar-group", "sales");
	expect(details).toHaveAttribute("name", "sections");
	expect(details?.parentElement?.tagName).toBe("LI");
	const label = screen.getByText("Orders");
	expect(label).toHaveClass("baui-sidebar-label");
	const summary = label.parentElement;
	expect(summary?.tagName).toBe("SUMMARY");
	expect(summary).toHaveClass("baui-sidebar-summary");
	expect(screen.getByText("Orders icon").parentElement).toHaveAttribute("aria-hidden", "true");
	expect(summary?.lastElementChild).toHaveClass("baui-chevron", "baui-sidebar-chevron");
	expect(summary?.lastElementChild).toHaveAttribute("aria-hidden", "true");
	expect(details?.lastElementChild).toHaveClass("baui-sidebar-list");
	expect(screen.getByRole("link", { hidden: true, name: "Returns" })).not.toBeVisible();
	await user.click(label);
	expect(details).toHaveAttribute("open");
	expect(screen.getByRole("link", { name: "Returns" })).toBeVisible();
});

test("open shows the links from the start and a group needs no icon", () => {
	render(
		<ul>
			<SidebarGroup label="Collections" open>
				<SidebarLink href="#summer">Summer</SidebarLink>
			</SidebarGroup>
		</ul>,
	);
	expect(screen.getByRole("link", { name: "Summer" })).toBeVisible();
	expect(screen.getByText("Collections").previousElementSibling).toBeNull();
});
