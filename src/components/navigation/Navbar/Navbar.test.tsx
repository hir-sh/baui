import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import Navbar from "./Navbar";

test("the named landmark defaults to automatic positioning and accepts a local theme", () => {
	const ref = createRef<HTMLElement>();
	const { rerender } = render(<Navbar ref={ref} aria-label="Store" className="header" data-theme="dark" />);
	const nav = screen.getByRole("navigation", { name: "Store" });
	expect(ref.current).toBe(nav);
	expect(nav).toHaveClass("baui-navbar", "header");
	expect(nav).toHaveAttribute("data-position", "auto");
	expect(nav).toHaveAttribute("data-theme", "dark");
	rerender(<Navbar aria-label="Store" position="bottom" />);
	expect(nav).toHaveAttribute("data-position", "bottom");
});
