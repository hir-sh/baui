import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import AsideLayout from "./AsideLayout";

it("orders both columns as a phone shows them", () => {
	const ref = createRef<HTMLDivElement>();
	const view = (narrow?: "after" | "before") => (
		<AsideLayout ref={ref} aside={<p>Order</p>} className="checkout" narrow={narrow}>
			<p>Address</p>
		</AsideLayout>
	);
	const { rerender } = render(view());
	expect(ref.current).toHaveClass("baui-aside", "checkout");
	expect(ref.current).toHaveTextContent("AddressOrder");
	const address = screen.getByText("Address");
	expect(address.parentElement).toHaveClass("baui-aside-main");
	expect(screen.getByText("Order").parentElement).toHaveClass("baui-aside-side");
	rerender(view("before"));
	expect(ref.current).toHaveTextContent("OrderAddress");
	expect(screen.getByText("Address"), "Keeps what people entered").toBe(address);
});
