import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import Heading from "@/components/foundations/Heading";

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
it("adds a subtitle after the heading and a named link with a hidden chevron", () => {
	render(
		<PanelHeader link={{ href: "/calendar", children: "Calendar" }} subtitle="1 to 7 Dec">
			<Heading>This week</Heading>
		</PanelHeader>,
	);
	const header = screen.getByRole("heading", { name: "This week" }).parentElement;
	const link = screen.getByRole("link", { name: "Calendar" });
	expect(link).toHaveAttribute("href", "/calendar");
	expect(link.querySelector(".baui-chevron")).toHaveAttribute("aria-hidden", "true");
	expect(header?.children[1]).toHaveTextContent("1 to 7 Dec");
	expect(header?.lastElementChild).toBe(link);
});

it("leaves out an empty subtitle", () => {
	const { rerender } = render(
		<PanelHeader subtitle={null}>
			<Heading>Agents</Heading>
		</PanelHeader>,
	);
	const header = screen.getByRole("heading", { name: "Agents" }).parentElement;
	expect(header?.children).toHaveLength(1);
	rerender(
		<PanelHeader subtitle="">
			<Heading>Agents</Heading>
		</PanelHeader>,
	);
	expect(header?.children).toHaveLength(1);
	rerender(
		<PanelHeader>
			<Heading>Agents</Heading>
		</PanelHeader>,
	);
	expect(header?.children).toHaveLength(1);
});
