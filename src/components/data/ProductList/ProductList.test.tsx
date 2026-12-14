import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import ProductList from "./ProductList";

it("only adds a scroll stop to the preview and preserves ordered list attributes", () => {
	const ref = createRef<HTMLOListElement>();
	const { rerender } = render(
		<ProductList ref={ref} aria-label="Trending" className="ranked" start={5} bleed>
			<li>Cap</li>
		</ProductList>,
	);
	const list = screen.getByRole("list", { name: "Trending" });
	expect(list).toBe(ref.current);
	expect(list).toHaveClass("baui-products", "ranked");
	expect(list).toHaveAttribute("start", "5");
	expect(list).toHaveAttribute("data-bleed", "true");
	expect(list).toHaveAttribute("tabindex", "0");
	rerender(
		<ProductList expanded>
			<li>Cap</li>
		</ProductList>,
	);
	expect(list).not.toHaveAttribute("tabindex");
	expect(list).toHaveAttribute("data-expanded", "true");
});
