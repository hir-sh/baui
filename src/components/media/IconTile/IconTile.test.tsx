import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import IconTile from "./IconTile";

it("hides a decorative tile and names a meaningful one", () => {
	const { container, rerender } = render(
		<IconTile className="row" size="lg" tone="pink">
			<svg />
		</IconTile>,
	);
	const tile = container.firstElementChild;
	expect(tile).toHaveAttribute("aria-hidden", "true");
	expect(tile).not.toHaveAttribute("role");
	expect(tile).toHaveClass("baui-icon-tile", "row");
	expect(tile).toHaveAttribute("data-size", "lg");
	expect(tile).toHaveAttribute("data-tone", "pink");
	rerender(
		<IconTile label="Story">
			<svg />
		</IconTile>,
	);
	const story = screen.getByRole("img", { name: "Story" });
	expect(story).not.toHaveAttribute("aria-hidden");
	expect(story).not.toHaveAttribute("data-size");
	expect(story).not.toHaveAttribute("data-tone");
});
