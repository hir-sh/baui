import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import InboxStepLink from "./InboxStepLink";

it("leads back with an arrow that stays out of its name", () => {
	const ref = createRef<HTMLAnchorElement>();
	render(
		<InboxStepLink ref={ref} className="back" href="#conversations" to="list">
			Conversations
		</InboxStepLink>,
	);
	const link = screen.getByRole("link", { name: "Conversations" });
	expect(link).toBe(ref.current);
	expect(link).toHaveAttribute("href", "#conversations");
	expect(link).toHaveAttribute("data-to", "list");
	expect(link).toHaveAttribute("data-variant", "quiet");
	expect(link).toHaveClass("baui-inbox-step", "back");
	expect(link).not.toHaveClass("baui-icon-button");
	expect(link.firstElementChild).toHaveClass("baui-chevron");
	expect(link.firstElementChild).toHaveAttribute("aria-hidden", "true");
});

it("is as wide as its arrow when aria-label names it", () => {
	render(<InboxStepLink aria-label="Conversation" href="#chat" to="chat" />);
	const link = screen.getByRole("link", { name: "Conversation" });
	expect(link).toHaveClass("baui-inbox-step", "baui-icon-button");
	expect(link.querySelector(".baui-chevron")).not.toBeNull();
});

it("leads on to the details without an arrow", () => {
	render(
		<InboxStepLink href="#customer" to="details">
			Customer
		</InboxStepLink>,
	);
	expect(screen.getByRole("link", { name: "Customer" }).querySelector(".baui-chevron")).toBeNull();
});
