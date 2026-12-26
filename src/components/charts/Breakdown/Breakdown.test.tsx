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
		["peach", "60%", "30%"],
		["sky", "90%", "10%"],
	]);
	expect(texts()).toEqual([
		["", "Online store", "60", "60%"],
		["", "Shops", "30", "30%"],
		["", "Marketplace", "10", "10%"],
	]);
	const swatches = Array.from(container.querySelectorAll<HTMLElement>("li > .baui-chart-fill"));
	expect(swatches.map(({ dataset }) => dataset["tone"])).toEqual(["lavender", "peach", "sky"]);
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

test("shows no empty box while the total is an empty text", () => {
	const { container } = render(<Breakdown items={items} total="" variant="ring" />);
	expect(container.querySelector(".baui-breakdown-total")).toBeNull();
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
	expect(parts(container)).toEqual([["mint", "0%", "100%"]]);
});

test("ranks parts against the largest one, with pictures and without shares", () => {
	const { container, rerender } = render(
		<Breakdown
			aria-label="Best products"
			formatValue={(value) => `$${String(value)}`}
			items={[
				{ label: "Chair", media: <img alt="" src="chair.webp" />, value: 200 },
				{ label: "Lamp", value: 50 },
				{ label: "Broken", value: NaN },
				{ label: "Other", tone: "gray", value: 100 },
			]}
			total="$350"
			variant="ranked"
		/>,
	);
	expect(screen.getByRole("figure", { name: "Best products" })).toHaveAttribute("data-variant", "ranked");
	expect(screen.getByText("$350")).toHaveClass("baui-breakdown-total");
	expect(screen.getByRole("list").tagName).toBe("OL");
	expect(screen.getAllByRole("listitem").map(({ textContent }) => textContent)).toEqual([
		"Chair$200",
		"Lamp$50",
		"Broken$0",
		"Other$100",
	]);
	const bars = () =>
		Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-fill"), ({ dataset, style }) => [
			dataset["tone"],
			style.getPropertyValue("--baui-part-share"),
		]);
	expect(bars()).toEqual([
		[undefined, "100%"],
		[undefined, "25%"],
		[undefined, "0%"],
		["gray", "50%"],
	]);
	const pictures = container.querySelectorAll(".baui-breakdown-media");
	expect(pictures).toHaveLength(1);
	expect(pictures[0]).toHaveAttribute("aria-hidden", "true");
	expect(pictures[0]?.querySelector("img")).toHaveAttribute("src", "chair.webp");
	rerender(<Breakdown items={[{ label: "Chair", value: 0 }]} variant="ranked" />);
	expect(bars()).toEqual([[undefined, "0%"]]);
	expect(container.querySelector(".baui-breakdown-total")).toBeNull();
});

test("parts lead to their page and carry a short note, in every form", () => {
	const linked = [
		{ detail: "+12%", href: "/online", label: "Online store", value: 3 },
		{ detail: "3 days", label: "Fair", value: 1 },
	];
	const { rerender } = render(<Breakdown items={linked} lang="en" />);
	for (const variant of ["bar", "ring", "ranked"] as const) {
		rerender(<Breakdown items={linked} lang="en" variant={variant} />);
		expect(screen.getByRole("link", { name: "Online store" })).toHaveAttribute("href", "/online");
		expect(screen.getAllByRole("link")).toHaveLength(1);
		expect(screen.getByText("+12%").tagName).toBe("SMALL");
		expect(screen.getByText("3 days").parentElement).toHaveTextContent(/^Fair ?3 days/u);
	}
	rerender(<Breakdown items={items} />);
	expect(document.querySelector("small")).toBeNull();
});
