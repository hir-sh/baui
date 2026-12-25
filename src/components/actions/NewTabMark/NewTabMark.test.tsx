import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import NewTabMark from "./NewTabMark";

it("draws an arrow and tells the label to screen readers, and nothing without a label", () => {
	const { container, rerender } = render(<NewTabMark label="(opens in a new tab)" />);
	expect(container.querySelector("svg")).toHaveClass("baui-new-tab");
	expect(container.querySelector("path")).toHaveAttribute("d", "M7 17 17 7M8 7h9v9");
	expect(screen.getByText("(opens in a new tab)")).toHaveClass("baui-sr");
	// The space keeps the label apart from the word before it.
	expect(container.textContent).toBe(" (opens in a new tab)");
	rerender(<NewTabMark label="" />);
	expect(container).toBeEmptyDOMElement();
});
