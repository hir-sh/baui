import { fireEvent, render, screen } from "@testing-library/react";
import { channels, dots, guide, labels, rows, series, zones } from "@tests/chartData";
import type { ReactElement } from "react";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

const tip = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-tip");
const place = (container: HTMLElement) => {
	const style = tip(container)?.style;
	return [style?.getPropertyValue("--baui-chart-share"), style?.insetBlockStart];
};

test("the label of a line stands over its point, or over the higher one of two", () => {
	const { container, rerender } = render(
		<Chart {...labels} data={series.data.map(({ label, value }) => ({ label, value }))} />,
	);
	const slider = screen.getByRole("slider");
	fireEvent.focus(slider);
	fireEvent.change(slider, { target: { value: "3" } });
	expect(place(container)).toEqual(["0.75", "80%"]);
	expect(guide(container)).toHaveStyle({ insetInlineStart: "75%", insetBlockStart: "80%" });
	expect(rows(container)).toEqual(["Thu", "40"]);
	rerender(<Chart {...series} />);
	expect(place(container)).toEqual(["0.75", "45%"]);
	expect(guide(container)).toHaveStyle({ insetBlockStart: "45%" });
	expect(rows(container)).toEqual(["Thu", "40 W", "110 W"]);
	expect(container.querySelectorAll(".baui-chart-pair path.baui-chart-comparison")).toHaveLength(1);
});

test("lists several series beside the guide, on the side with more room", () => {
	const { container } = render(<Chart {...channels} />);
	const list = (index: number) => {
		fireEvent.pointerEnter(zones(container)[index] ?? document.body);
		const element = container.querySelector<HTMLElement>(".baui-chart-list");
		return [element?.dataset["flipped"], element?.style.getPropertyValue("--baui-chart-lead")];
	};
	expect([0, 1, 2].map(list)).toEqual([
		["false", "0"],
		["false", "0.5"],
		["true", "0"],
	]);
	expect(guide(container)).toHaveStyle({ insetBlockStart: "0" });
	expect(tip(container)).toBeNull();
	expect(container.querySelector(".baui-chart-readout")).toHaveAttribute("data-bars", "false");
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
	expect(rows(container)).toEqual(["Mon", "No data", "50 W"]);
	expect(slider).toHaveAttribute("aria-valuetext", "Mon No data, Previous week 50 W");
	fireEvent.change(slider, { target: { value: "1" } });
	expect(dots(container)).toEqual([["100%", "50%"]]);
	expect(container.querySelector(".baui-chart-dot")).not.toHaveClass("baui-chart-comparison");
	rerender(<Chart {...labels} data={[{ label: "Mon", value: null }]} min={-200} />);
	expect(dots(container)).toEqual([]);
	expect(tip(container), "The label stands on the zero line").toHaveStyle({ insetBlockStart: "50%" });
	expect(rows(container)).toEqual(["Mon", "–"]);
});

test("the label of a missing day stands where the line bridges it, or level with the nearest reading", () => {
	const data = [null, 200, null, null, 50, null].map((value, index) => ({ label: `Day ${String(index)}`, value }));
	const { container } = render(<Chart {...labels} data={data} />);
	const slider = screen.getByRole("slider");
	fireEvent.focus(slider);
	const heights = data.map((_, index) => {
		fireEvent.change(slider, { target: { value: String(index) } });
		return tip(container)?.style.insetBlockStart;
	});
	expect(heights).toEqual(["0%", "0%", "25%", "50%", "75%", "75%"]);
});

test("the label of a line below zero stands on its point, and the label of a missing bar on the zero line", () => {
	const data = [100, null, -50].map((value, index) => ({ label: `Day ${String(index)}`, value }));
	const heights = (chart: ReactElement) => {
		const { container, unmount } = render(chart);
		const found = zones(container).map((zone) => {
			fireEvent.pointerEnter(zone);
			return tip(container)?.style.insetBlockStart;
		});
		unmount();
		return found;
	};
	expect(heights(<Chart {...labels} data={data} min={-200} />)).toEqual(["25%", "43.75%", "62.5%"]);
	expect(heights(<Chart {...labels} data={data} min={-200} variant="bar" />)).toEqual(["25%", "50%", "50%"]);
});

test("a value beyond the scale is marked at the edge and read out in full", () => {
	const data = [500, -500].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} />);
	fireEvent.focus(screen.getByRole("slider"));
	expect(dots(container)).toEqual([["0%", "0%"]]);
	expect(place(container)).toEqual(["0", "0%"]);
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
	expect(marks(".baui-chart-dot")).toEqual(["lavender", "peach"]);
	expect(marks(".baui-chart-rows path")).toEqual(["lavender", "peach", "sky"]);
	expect(dots(container)).toEqual([
		["50%", "50%"],
		["50%", "75%"],
	]);
});

// The bars drawn again under the pointer: their slot, and the place and height of each.
const strong = (container: HTMLElement) => {
	const band = container.querySelector<HTMLElement>(".baui-chart-band");
	const bars = band?.querySelectorAll<HTMLElement>(".baui-chart-fill") ?? [];
	return [
		[band?.style.insetInlineStart, band?.style.inlineSize],
		...Array.from(bars, ({ style }) => [style.insetBlockEnd, style.blockSize]),
	];
};

test("the bars under the pointer are drawn again in place, with the label over the highest", () => {
	const { container } = render(<Chart {...series} variant="bar" />);
	fireEvent.pointerEnter(zones(container)[3] ?? document.body);
	expect(strong(container)).toEqual([
		["60%", "20%"],
		["0%", "20%"],
		["0%", "55%"],
	]);
	expect(place(container)).toEqual(["0.7", "45%"]);
	expect(rows(container)).toEqual(["Thu", "40 W", "110 W"]);
	expect(dots(container)).toEqual([]);
	expect(guide(container)).toBeNull();
	expect(container.querySelectorAll(".baui-chart-pair .baui-chart-fill")).toHaveLength(1);
});

test("the label of a bar below zero stands on the zero line", () => {
	const data = [50, -50].map((value, index) => ({ label: `Day ${String(index)}`, value }));
	const { container } = render(<Chart {...labels} data={data} min={-200} variant="bar" />);
	fireEvent.pointerEnter(zones(container)[1] ?? document.body);
	expect(strong(container)).toEqual([
		["50%", "50%"],
		["37.5%", "12.5%"],
	]);
	expect(place(container)).toEqual(["0.75", "50%"]);
	expect(rows(container)).toEqual(["Day 1", "-50"]);
});

test("lists the parts of a stack beside its slot, each with a sample of its bar", () => {
	const { container } = render(<Chart {...channels} variant="bar" stacked />);
	const leads = zones(container).map((zone) => {
		fireEvent.pointerEnter(zone);
		const list = container.querySelector<HTMLElement>(".baui-chart-list");
		return [list?.dataset["flipped"], Number(list?.style.getPropertyValue("--baui-chart-lead")).toFixed(3)];
	});
	expect(leads).toEqual([
		["false", "0.333"],
		["false", "0.667"],
		["true", "0.333"],
	]);
	expect(container.querySelectorAll(".baui-chart-rows .baui-chart-fill")).toHaveLength(3);
});

test("a stack reads out its total first, without a sample", () => {
	const { container } = render(<Chart {...channels} variant="bar" stacked />);
	const slider = screen.getByRole("slider", { name: "Orders" });
	expect(slider).toHaveAttribute("aria-valuetext", "Mon 60, Online store 30, Shops 20, Marketplace 10");
	fireEvent.focus(slider);
	expect(rows(container).slice(0, 5)).toEqual(["Mon", "Orders", "60", "Online store", "30"]);
	expect(container.querySelectorAll(".baui-chart-rows .baui-chart-swatch")).toHaveLength(3);
});
