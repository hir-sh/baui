import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import ShortcutKeys from "./ShortcutKeys";

it("draws the keys for eyes only and nothing without keys", () => {
	const { container, rerender } = render(<ShortcutKeys keys="Ctrl P" />);
	expect(screen.getByText("Ctrl P")).toHaveClass("baui-kbd");
	expect(container.firstElementChild).toHaveAttribute("aria-hidden", "true");
	expect(container.firstElementChild).toHaveClass("baui-menu-keys");
	rerender(<ShortcutKeys keys={undefined} />);
	expect(container).toBeEmptyDOMElement();
});
