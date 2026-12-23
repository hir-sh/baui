import { fireEvent, render, screen } from "@testing-library/react";
import { channels, dots, guide, labels, rows, series, unscaled, zones } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

test.each([
	[0, "start", "true"],
	[1, null, "false"],
	[2, null, "true"],
	[4, null, "false"],
	[5, "end", "true"],
] as const)("keeps the readout of sample %i in bounds", (index, alignment, below) => {
	const data = [200, 176, 178, 80, 120, 190].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} peakIndex={index} />);
	fireEvent.focus(screen.getByRole("slider"));
	expect(guide(container)).toHaveAttribute("data-below", below);
	expect(guide(container)?.firstElementChild).toHaveClass("baui-tooltip");
	expect(guide(container)?.firstElementChild?.getAttribute("data-align")).toBe(alignment);
});

test("lists the values beside the guide, on the side with more room", () => {
	const { container } = render(<Chart {...series} />);
	const list = (index: number) => {
		fireEvent.pointerEnter(zones(container)[index] ?? document.body);
		const element = container.querySelector<HTMLElement>(".baui-chart-list");
		return [element?.dataset["flipped"], element?.style.getPropertyValue("--baui-chart-lead")];
	};
	expect([0, 1, 2, 3, 4].map(list)).toEqual([
		["false", "0"],
		["false", "0.25"],
		["false", "0.5"],
		["true", "0.25"],
		["true", "0"],
	]);
});

test("a missing value is named, without a dot", () => {
	const data = [
		{ label: "Mon", value: null, comparison: 50 },
		{ label: "Tue", value: 100, comparison: null },
	];
	const chart = <Chart {...series} data={data} missingLabel="No data" peakIndex={0} />;
	const { container, rerender } = render(chart);
	const slider = screen.getByRole("slider");
	fireEvent.focus(slider);
	expect(dots(container)).toEqual([["0%", "75%"]]);
	expect(container.querySelector(".baui-chart-dot")).toHaveClass("baui-chart-comparison");
	expect(rows(container)).toEqual(["Mon", "Power", "No data", "Previous week", "50 W"]);
	expect(slider).toHaveAttribute("aria-valuetext", "Mon No data, Previous week 50 W");
	fireEvent.change(slider, { target: { value: "1" } });
	expect(dots(container)).toEqual([["100%", "50%"]]);
	expect(container.querySelector(".baui-chart-dot")).not.toHaveClass("baui-chart-comparison");
	rerender(<Chart {...labels} data={[{ label: "Mon", value: null }]} min={-200} />);
	expect(dots(container)).toEqual([]);
	expect(guide(container), "The label stands on the zero line").toHaveStyle({ insetBlockStart: "50%" });
	expect(rows(container)).toEqual(["Mon", "–"]);
});

test("the label of a missing day stands where the line bridges it, or level with the nearest reading", () => {
	const data = [null, 200, null, null, 50, null].map((value, index) => ({ label: `Day ${String(index)}`, value }));
	const { container } = render(<Chart {...labels} data={data} />);
	const slider = screen.getByRole("slider");
	fireEvent.focus(slider);
	const heights = data.map((_, index) => {
		fireEvent.change(slider, { target: { value: String(index) } });
		return guide(container)?.style.insetBlockStart;
	});
	expect(heights).toEqual(["0%", "0%", "25%", "50%", "75%", "75%"]);
});

test("a value beyond the scale is marked at the edge and read out in full", () => {
	const data = [500, -500].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} />);
	fireEvent.focus(screen.getByRole("slider"));
	expect(dots(container)).toEqual([["0%", "0%"]]);
	expect(guide(container)).toHaveAttribute("data-below", "true");
	expect(rows(container)).toEqual(["500", "500"]);
	fireEvent.change(screen.getByRole("slider"), { target: { value: "1" } });
	expect(dots(container)).toEqual([["100%", "100%"]]);
});

test("reads out every series by name, with a sample of its line", () => {
	const { container } = render(<Chart {...channels} max={100} peakIndex={1} />);
	const slider = screen.getByRole("slider", { name: "Orders" });
	expect(slider).toHaveAttribute("aria-valuetext", "Tue, Online store 50, Shops 25, Marketplace –");
	fireEvent.focus(slider);
	expect(rows(container)).toEqual(["Tue", "Online store", "50", "Shops", "25", "Marketplace", "–"]);
	const marks = (selector: string) =>
		Array.from(container.querySelectorAll<HTMLElement>(selector), ({ dataset }) => dataset["tone"]);
	expect(marks(".baui-chart-dot")).toEqual(["lavender", "amber"]);
	expect(marks(".baui-chart-rows path")).toEqual(["lavender", "amber", "indigo"]);
	expect(dots(container)).toEqual([
		["50%", "50%"],
		["50%", "75%"],
	]);
});

const band = (container: HTMLElement) => {
	const style = container.querySelector<HTMLElement>(".baui-chart-band")?.style;
	return style && [style.insetInlineStart, style.inlineSize];
};

test("a band covers the slot of a bar, with the list beside it", () => {
	const { container } = render(<Chart {...series} variant="bar" />);
	const at = (index: number) => {
		fireEvent.pointerEnter(zones(container)[index] ?? document.body);
		const list = container.querySelector<HTMLElement>(".baui-chart-list");
		return [band(container), list?.dataset["flipped"], list?.style.getPropertyValue("--baui-chart-lead")];
	};
	expect(at(0)).toEqual([["0%", "20%"], "false", "0.2"]);
	expect(at(4)).toEqual([["80%", "20%"], "true", "0.2"]);
	expect(dots(container)).toEqual([]);
	expect(guide(container)).toBeNull();
	expect(container.querySelectorAll(".baui-chart-rows .baui-chart-fill")).toHaveLength(2);
});

test("the label of a single bar stands beside its slot, clear of the bar", () => {
	const data = [50, -50, 20].map((value, index) => ({ label: `Day ${String(index)}`, value }));
	const { container } = render(<Chart {...unscaled} data={data} variant="bar" />);
	fireEvent.pointerEnter(zones(container)[0] ?? document.body);
	expect(band(container)).toEqual(["0%", "33.333%"]);
	expect(guide(container)).toBeNull();
	const label = container.querySelector<HTMLElement>(".baui-chart-list");
	expect(label).toHaveAttribute("data-flipped", "false");
	expect(label).toHaveTextContent(/^Day 050$/u);
	expect(rows(container)).toEqual(["Day 0", "50"]);
	fireEvent.pointerEnter(zones(container)[2] ?? document.body);
	expect(container.querySelector(".baui-chart-list")).toHaveAttribute("data-flipped", "true");
});

test("a stack reads out its total first, without a sample", () => {
	const { container } = render(<Chart {...channels} variant="bar" stacked />);
	const slider = screen.getByRole("slider", { name: "Orders" });
	expect(slider).toHaveAttribute("aria-valuetext", "Mon 60, Online store 30, Shops 20, Marketplace 10");
	fireEvent.focus(slider);
	expect(rows(container).slice(0, 5)).toEqual(["Mon", "Orders", "60", "Online store", "30"]);
	expect(container.querySelectorAll(".baui-chart-rows .baui-chart-swatch")).toHaveLength(3);
});
