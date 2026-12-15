import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Heading from "@/components/foundations/Heading";

import Panel from "./Panel";

it("exposes the full-width section as a region named by its heading", () => {
	const panel = createRef<HTMLElement>();
	render(
		<Panel ref={panel} aria-labelledby="orders" className="orders" fullWidth>
			<Heading id="orders">Orders</Heading>
		</Panel>,
	);
	expect(panel.current).toBe(screen.getByRole("region", { name: "Orders" }));
	expect(panel.current).toHaveClass("baui-panel", "orders");
	expect(panel.current).toHaveAttribute("data-full-width", "true");
	expect(panel.current).not.toHaveAttribute("data-tone");
	expect(panel.current).not.toHaveAttribute("data-variant");
});

it("reads an attention card before its dismiss control", () => {
	render(
		<Panel aria-labelledby="draft" dismiss={<button type="button">Dismiss</button>} tone="mint" variant="pending">
			<Heading id="draft">A reply needs approval</Heading>
			<a href="#draft">Read the draft</a>
		</Panel>,
	);
	const card = screen.getByRole("region", { name: "A reply needs approval" });
	expect(card).toHaveAttribute("data-tone", "mint");
	expect(card).toHaveAttribute("data-variant", "pending");
	const [link, dismiss] = [screen.getByRole("link"), screen.getByRole("button", { name: "Dismiss" })];
	expect(link.compareDocumentPosition(dismiss) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
	expect(card.lastElementChild).toContainElement(dismiss);
});

it("leaves out the dismiss corner when the slot is empty", () => {
	render(
		<Panel aria-label="Tip" dismiss={false}>
			<p>Drafts wait here.</p>
		</Panel>,
	);
	expect(screen.getByRole("region", { name: "Tip" }).children).toHaveLength(1);
});
