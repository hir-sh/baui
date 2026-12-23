import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import Breakdown from "./Breakdown";

const items = [
	{ label: "Online store", value: 60 },
	{ label: "Shops", value: 30 },
	{ label: "Marketplace", value: 10 },
];
const parts = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-breakdown-parts > *"), ({ dataset, style }) => [
		dataset["tone"],
		style.getPropertyValue("--baui-part-from"),
		style.getPropertyValue("--baui-part-share"),
	]);
const texts = () =>
	screen.getAllByRole("listitem").map(({ children }) => Array.from(children, ({ textContent }) => textContent));

test("splits a total and lists every part with its amount and share", () => {
	const ref = createRef<HTMLElement>();
	const { container } = render(
		<Breakdown ref={ref} aria-label="Orders by channel" className="orders" items={items} lang="en" />,
	);
	expect(ref.current).toBe(screen.getByRole("figure", { name: "Orders by channel" }));
	expect(ref.current).toHaveClass("baui-breakdown", "orders");
	expect(ref.current).toHaveAttribute("data-variant", "bar");
	expect(container.querySelector(".baui-breakdown-parts")).toHaveAttribute("aria-hidden", "true");
	expect(container.querySelector(".baui-breakdown-total")).toBeNull();
	expect(parts(container)).toEqual([
		["lavender", "0%", "60%"],
		["amber", "60%", "30%"],
		["indigo", "90%", "10%"],
	]);
	expect(texts()).toEqual([
		["", "Online store", "60", "60%"],
		["", "Shops", "30", "30%"],
		["", "Marketplace", "10", "10%"],
	]);
	const swatches = Array.from(container.querySelectorAll<HTMLElement>("li > .baui-chart-fill"));
	expect(swatches.map(({ dataset }) => dataset["tone"])).toEqual(["lavender", "amber", "indigo"]);
});

test("takes tones, a total, formats and the shape of a ring", () => {
	const { container } = render(
		<Breakdown
			formatShare={(share) => `${String(share * 1000)} of 1,000`}
			formatValue={(value) => `$${String(value)}`}
			items={[
				{ label: "Rent", tone: "mint", value: 25 },
				{ label: "Food", value: 75 },
			]}
			total="$100"
			variant="ring"
		/>,
	);
	expect(container.querySelector("figure")).toHaveAttribute("data-variant", "ring");
	expect(container.querySelector(".baui-breakdown-total")).toHaveTextContent("$100");
	expect(parts(container).map(([tone]) => tone)).toEqual(["mint", "lavender"]);
	expect(texts()).toEqual([
		["", "Rent", "$25", "250 of 1,000"],
		["", "Food", "$75", "750 of 1,000"],
	]);
});

test("writes shares in its own language", () => {
	render(<Breakdown items={[{ label: "كل شيء", value: 3 }]} lang="ar-EG" />);
	expect(texts()).toEqual([["", "كل شيء", "3", "١٠٠٪؜"]]);
});

test("keeps parts without an amount in the list, and an empty track without any", () => {
	const none = [
		{ label: "Open", value: 0 },
		{ label: "Broken", value: NaN },
		{ label: "Refund", value: -5 },
	];
	const { container, rerender } = render(<Breakdown items={none} lang="en" />);
	expect(parts(container)).toEqual([]);
	expect(texts().map(([, , ...rest]) => rest)).toEqual([
		["0", "0%"],
		["0", "0%"],
		["0", "0%"],
	]);
	rerender(<Breakdown items={[...none, { label: "Done", value: 4 }]} lang="en" />);
	expect(parts(container)).toEqual([["pink", "0%", "100%"]]);
});
