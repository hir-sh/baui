import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import DescriptionList from "./DescriptionList";

it("pairs each term with its details and keeps native props", () => {
	const ref = createRef<HTMLDListElement>();
	const { rerender } = render(
		<DescriptionList ref={ref} aria-label="Order details" className="order">
			<div>
				<dt>Status</dt>
				<dd>Paid</dd>
			</div>
			<div>
				<dt>Ship to</dt>
				<dd>Leila Hassan</dd>
				<dd>12 Harbor Road</dd>
			</div>
		</DescriptionList>,
	);
	const list = screen.getByLabelText("Order details");
	expect(list).toBe(ref.current);
	expect(list).toBeInstanceOf(HTMLDListElement);
	expect(list).toHaveClass("baui-description-list", "order");
	expect(list).toHaveAttribute("data-layout", "rows");
	expect(screen.getAllByRole("term").map((term) => term.textContent)).toEqual(["Status", "Ship to"]);
	expect(screen.getAllByRole("definition")).toHaveLength(3);
	expect(list).not.toHaveAttribute("data-align");
	rerender(<DescriptionList align="end" aria-label="Order details" />);
	expect(list).toHaveAttribute("data-align", "end");
	rerender(<DescriptionList aria-label="Order details" layout="grid" />);
	expect(list).toHaveAttribute("data-layout", "grid");
});
