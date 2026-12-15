import { render } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Grid from "./Grid";

it("returns to automatic columns and default spacing when overrides are removed", () => {
	const grid = createRef<HTMLDivElement>();
	const { rerender } = render(<Grid ref={grid} className="products" columns={3} gap="lg" minColumnWidth="sm" />);
	expect(grid.current).toHaveClass("baui-grid", "products");
	expect(grid.current).toHaveAttribute("data-columns", "3");
	expect(grid.current).toHaveAttribute("data-gap", "lg");
	expect(grid.current).toHaveAttribute("data-min", "sm");
	rerender(<Grid ref={grid} />);
	expect(grid.current).not.toHaveAttribute("data-columns");
	expect(grid.current).not.toHaveAttribute("data-gap");
	expect(grid.current).not.toHaveAttribute("data-min");
});
