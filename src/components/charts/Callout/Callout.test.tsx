import { fireEvent, render, screen } from "@testing-library/react";
import { channels, dots, guide, labels, rows, series, zones } from "@tests/chartData";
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
	expect(marks(".baui-chart-dot")).toEqual(["lavender", "yellow"]);
	expect(marks(".baui-chart-rows path")).toEqual(["lavender", "yellow", "pink"]);
	expect(dots(container)).toEqual([
		["50%", "50%"],
		["50%", "75%"],
	]);
});
