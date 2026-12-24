import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import SplitLayout from "./SplitLayout";

const list = <nav aria-label="Orders" />;

it("puts the list before the open item and marks when the address names one", () => {
	const ref = createRef<HTMLDivElement>();
	const { rerender } = render(
		<SplitLayout
			ref={ref}
			back={{ children: "All orders", className: "way", href: "#orders" }}
			className="orders"
			list={list}
			open
		>
			<h2>Order 1042</h2>
		</SplitLayout>,
	);
	expect(ref.current).toHaveClass("baui-split", "orders");
	expect(ref.current).toHaveAttribute("data-open", "true");
	const heading = screen.getByRole("heading", { name: "Order 1042" });
	const back = screen.getByRole("link", { name: "All orders" });
	expect(screen.getByRole("navigation").compareDocumentPosition(back)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	expect(back.compareDocumentPosition(heading)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
	expect(back).toHaveClass("baui-split-back", "way");
	expect(back).toHaveAttribute("data-variant", "quiet");
	rerender(
		<SplitLayout ref={ref} list={list}>
			<h2>Order 1042</h2>
		</SplitLayout>,
	);
	expect(ref.current).not.toHaveAttribute("data-open");
	expect(ref.current?.querySelector(".baui-split-back")).toBeNull();
});
