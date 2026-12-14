import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, it } from "vitest";

import Metric from "./Metric";

it("pairs a formatted value with its term and a single spoken comparison", () => {
	const ref = createRef<HTMLDListElement>();
	const label = "Down 2.1% from November";
	render(
		<Metric
			ref={ref}
			className="comparison"
			image="rate.webp"
			label="Conversion"
			tone="blue"
			trend={{ direction: "down", value: "2.1%", label }}
			value="3.64%"
		/>,
	);
	expect(ref.current).toHaveClass("baui-metric", "comparison");
	expect(ref.current).toHaveAttribute("data-tone", "blue");
	expect(screen.getByRole("term")).toHaveTextContent("Conversion");
	const [value, change] = screen.getAllByRole("definition");
	expect(value).toHaveTextContent("3.64%");
	expect(change).toHaveAttribute("data-trend", "down");
	expect(screen.getByText(label)).toHaveClass("baui-sr");
	expect(screen.getByText("2.1%")).toHaveAttribute("aria-hidden", "true");
	expect(screen.getByRole("presentation")).toHaveAttribute("src", "rate.webp");
});

it("displays a zero without inventing a trend or loading an illustration", () => {
	render(<Metric label="Returns" value={0} />);
	expect(screen.getByRole("definition")).toHaveTextContent("0");
	expect(screen.queryByRole("presentation")).toBeNull();
});
