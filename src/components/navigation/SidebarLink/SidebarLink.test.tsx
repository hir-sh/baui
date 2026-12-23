import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import SidebarLink from "./SidebarLink";

test("a list item holds the link, the icon stays out of the name and current follows active", () => {
	const ref = createRef<HTMLAnchorElement>();
	const { rerender } = render(
		<ul>
			<SidebarLink ref={ref} className="main" href="/inbox" icon={<b>Inbox icon</b>} lang="en" active>
				Inbox
			</SidebarLink>
		</ul>,
	);
	const inbox = screen.getByRole("link", { name: "Inbox", current: "page" });
	expect(ref.current).toBe(inbox);
	expect(inbox).toHaveClass("baui-sidebar-link", "main");
	expect(inbox).toHaveAttribute("lang", "en");
	expect(inbox.parentElement?.tagName).toBe("LI");
	expect(screen.getByText("Inbox icon").parentElement).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByText("Inbox")).toHaveClass("baui-sidebar-label");
	rerender(
		<ul>
			<SidebarLink href="/inbox">Inbox</SidebarLink>
		</ul>,
	);
	expect(inbox).not.toHaveAttribute("aria-current");
	expect(inbox.querySelector("[aria-hidden]")).toBeNull();
	rerender(
		<ul>
			<SidebarLink aria-current="location" href="/inbox" active>
				Inbox
			</SidebarLink>
		</ul>,
	);
	expect(inbox).toHaveAttribute("aria-current", "location");
});

test("a count joins the link name", () => {
	render(
		<ul>
			<SidebarLink count={2} countLabel="2 unread" href="/inbox">
				Inbox
			</SidebarLink>
		</ul>,
	);
	const inbox = screen.getByRole("link", { name: "Inbox 2 unread" });
	expect(inbox.lastElementChild).toHaveClass("baui-badge");
	expect(screen.getByText("Inbox").textContent).toBe("Inbox");
});
