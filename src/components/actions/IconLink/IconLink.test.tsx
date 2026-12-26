import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import IconLink from "./IconLink";

it("is a link with the look of an icon button", () => {
	const { rerender } = render(<IconLink aria-label="Your cart" className="own" href="/cart" />);
	const link = screen.getByRole("link", { name: "Your cart" });
	expect(link).toHaveAttribute("href", "/cart");
	expect(link).toHaveAttribute("data-variant", "secondary");
	expect(link).toHaveClass("baui-action", "baui-icon-button", "own");
	rerender(<IconLink aria-label="Your cart" href="/cart" variant="quiet" />);
	expect(link).toHaveAttribute("data-variant", "quiet");
});
