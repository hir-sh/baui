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
