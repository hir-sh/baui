import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import PanelHeader from "./PanelHeader";

it("groups a section heading and its link in a native header", () => {
	render(
		<section>
			<PanelHeader className="title">
				<h2>Orders</h2>
				<a href="/orders">View all orders</a>
			</PanelHeader>
		</section>,
	);
	const header = screen.getByRole("link", { name: "View all orders" }).closest("header");
	expect(header).toHaveClass("baui-panel-header", "title");
	expect(header).toContainElement(screen.getByRole("heading", { name: "Orders" }));
});
