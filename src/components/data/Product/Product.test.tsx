import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Product from "./Product";

it("keeps the product link, price and position in the same ranked item", () => {
	const ref = createRef<HTMLLIElement>();
	render(
		<ol>
			<Product
				ref={ref}
				className="winner"
				detail="92 sold"
				image="bag.webp"
				name={<a href="/bag">Travel bag</a>}
				price="399,99 €"
				tone="mint"
				value={2}
			/>
		</ol>,
	);
	const item = screen.getByRole("listitem");
	expect(item).toBe(ref.current);
	expect(item).toHaveClass("baui-product", "winner");
	expect(item).toHaveAttribute("value", "2");
	expect(item).toHaveAttribute("data-tone", "mint");
	expect(screen.getByRole("presentation")).toHaveAttribute("src", "bag.webp");
	expect(screen.getByRole("link", { name: "Travel bag" })).toHaveAttribute("href", "/bag");
	expect(item).toHaveTextContent("92 sold");
	expect(screen.getByRole("strong")).toHaveTextContent("399,99 €");
});

const chair = { detail: "12 sold", image: "chair.webp", name: "Falun chair", price: "€420" };

it("is a link as a whole with an address", () => {
	const { rerender } = render(<Product {...chair} href="/falun" />);
	expect(screen.getByRole("link", { name: "Falun chair" })).toHaveAttribute("href", "/falun");
	expect(screen.getByRole("listitem")).toHaveAttribute("data-linked", "true");
	rerender(<Product {...chair} />);
	expect(screen.getByText("Falun chair").tagName).toBe("SPAN");
	expect(screen.getByRole("listitem")).not.toHaveAttribute("data-linked");
});
