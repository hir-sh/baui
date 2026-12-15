import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import NavbarLink from "./NavbarLink";

test("the icon stays out of the name and current follows the destination", () => {
	const ref = createRef<HTMLAnchorElement>();
	const { rerender } = render(
		<NavbarLink ref={ref} className="main" href="/shop" icon={<b>Shop icon</b>} active>
			Shop
		</NavbarLink>,
	);
	const shop = screen.getByRole("link", { name: "Shop", current: "page" });
	expect(shop).toHaveClass("baui-navbar-link", "main");
	expect(shop).toContainElement(screen.getByText("Shop icon"));
	expect(ref.current).toBe(shop);
	rerender(<NavbarLink href="/shop">Shop</NavbarLink>);
	expect(shop).not.toHaveAttribute("aria-current");
	expect(shop.querySelector("[aria-hidden]")).toBeNull();
	rerender(
		<NavbarLink aria-current="location" href="/shop" active>
			Shop
		</NavbarLink>,
	);
	expect(shop).toHaveAttribute("aria-current", "location");
});

test("a count joins the link name, spoken by its label when given", () => {
	const { rerender } = render(
		<NavbarLink count={2} countLabel="2 unread" href="/inbox">
			Inbox
		</NavbarLink>,
	);
	const inbox = screen.getByRole("link", { name: "Inbox 2 unread" });
	expect(inbox.lastElementChild).toHaveClass("baui-badge", "baui-navbar-count");
	expect(inbox.lastElementChild).toHaveAttribute("data-variant", "count");
	expect(screen.getByText("2")).toHaveAttribute("aria-hidden", "true");
	rerender(
		<NavbarLink count={7} href="/inbox">
			Inbox
		</NavbarLink>,
	);
	expect(screen.getByRole("link", { name: "Inbox 7" })).toBe(inbox);
	expect(screen.getByText("7")).not.toHaveAttribute("aria-hidden");
	expect(inbox.querySelector(".baui-sr")).toBeNull();
	rerender(<NavbarLink href="/inbox">Inbox</NavbarLink>);
	expect(inbox.querySelector(".baui-badge")).toBeNull();
	expect(inbox.textContent).toBe("Inbox");
});

test("a count of zero, false or an empty string renders no pill", () => {
	const { rerender } = render(
		<NavbarLink count={0} href="/inbox">
			Inbox
		</NavbarLink>,
	);
	const inbox = screen.getByRole("link", { name: "Inbox" });
	expect(inbox.textContent).toBe("Inbox");
	for (const count of [false, ""]) {
		rerender(
			<NavbarLink count={count} href="/inbox">
				Inbox
			</NavbarLink>,
		);
		expect(inbox.querySelector(".baui-badge")).toBeNull();
		expect(inbox.textContent).toBe("Inbox");
	}
});
