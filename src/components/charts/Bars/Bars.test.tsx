import { render } from "@testing-library/react";
import { channels, labels, series, unscaled } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

/** Column, start, length and look of each bar of each sample. */
const bars = (root: HTMLElement) =>
	Array.from(root.querySelectorAll(".baui-chart-bars > div"), (slot) =>
		Array.from(slot.querySelectorAll<HTMLElement>(":scope > .baui-chart-fill"), ({ dataset, style }) => [
			style.gridColumn,
			style.insetBlockEnd,
			style.blockSize,
			dataset["comparison"] === "true" ? "comparison" : dataset["tone"],
		]),
	);

/** Direction, start and length of each stack, then the share and tone of its parts from zero outward. */
const stacks = (root: HTMLElement) =>
	Array.from(root.querySelectorAll(".baui-chart-bars > div"), (slot) =>
		Array.from(slot.querySelectorAll<HTMLElement>(".baui-chart-stack"), ({ children, dataset, style }) => [
			dataset["down"] === "true" ? "down" : "up",
			style.insetBlockEnd,
			style.blockSize,
			...Array.from(children, (part) =>
				part instanceof HTMLElement
					? `${part.dataset["tone"] ?? ""} ${Number(part.style.flexGrow).toFixed(3)}`
					: "",
			),
		]),
	);

test("groups two bars per period with a common baseline and includes a zero amount", () => {
	const { container } = render(<Chart {...series} data={series.data.slice(-2)} variant="bar" />);
	expect(container.querySelector(".baui-chart-bars")).toHaveAttribute("data-columns", "2");
	expect(bars(container)).toEqual([
		[
			["1", "0%", "20%", undefined],
			["2", "0%", "55%", "comparison"],
		],
		[
			["1", "0%", "20%", undefined],
			["2", "0%", "0%", "comparison"],
		],
	]);
});

test("gives a single series one column", () => {
	const data = [
		{ label: "Sat", value: 200 },
		{ label: "Sun", value: 75 },
	];
	const { container } = render(<Chart {...labels} data={data} variant="bar" />);
	const root = container.querySelector<HTMLElement>(".baui-chart-bars");
	expect(root).toHaveAttribute("data-columns", "1");
	expect(root?.style.getPropertyValue("--baui-chart-columns")).toBe("1");
	expect(bars(container)).toEqual([[["1", "0%", "100%", undefined]], [["1", "0%", "37.5%", undefined]]]);
});

test("keeps grouped bars and the phone trend aligned with their own overview ticks", () => {
	const { container } = render(<Chart {...series} variant="bar" overview />);
	expect(bars(container)).toHaveLength(5);
	expect(container.querySelector('.baui-chart-ticks[data-bars="true"] span')).toHaveStyle({
		insetInlineStart: "10%",
	});
	expect(container.querySelector('.baui-chart-ticks[data-bars="false"] span')).toHaveStyle({
		insetInlineStart: "0%",
	});
	expect(container.querySelector(".baui-chart-lines .baui-chart-line")).toHaveAttribute(
		"d",
		expect.stringContaining("M0 192"),
	);
	const slots = Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-scrub"), ({ dataset, style }) => [
		dataset["bars"],
		style.gridTemplateColumns,
	]);
	expect(slots, "Each shape has its own readout").toEqual([
		["true", "1fr 1fr 1fr 1fr 1fr"],
		["false", "1fr 2fr 2fr 2fr 1fr"],
	]);
});

test("leaves out the bar of a missing value and keeps the others in their places", () => {
	const data = [
		{ label: "Sat", value: null, comparison: 100 },
		{ label: "Sun", value: 200, comparison: null },
		{ label: "Mon", value: 50 },
	];
	const { container } = render(<Chart {...series} data={data} variant="bar" />);
	expect(bars(container)).toEqual([
		[["2", "0%", "50%", "comparison"]],
		[["1", "0%", "100%", undefined]],
		[["1", "0%", "25%", undefined]],
	]);
});

test("several series stand side by side in their own tones", () => {
	const { container } = render(<Chart {...channels} variant="bar" />);
	expect(container.querySelector(".baui-chart-bars")).toHaveAttribute("data-columns", "3");
	expect(bars(container)[1]).toEqual([
		["1", "0%", "83.333%", "lavender"],
		["2", "0%", "41.667%", "peach"],
	]);
	expect(bars(container)[2]).toEqual([
		["1", "0%", "66.667%", "lavender"],
		["2", "0%", "0%", "peach"],
		["3", "0%", "33.333%", "sky"],
	]);
	expect(container.querySelector(".baui-chart-stack")).toBeNull();
});

test("stacks the parts of a sample and leaves out missing and empty ones", () => {
	const { container } = render(<Chart {...channels} variant="bar" stacked />);
	expect(container.querySelector(".baui-chart-bars")).toHaveAttribute("data-columns", "1");
	expect(container.querySelector(".baui-chart-scale")).toHaveTextContent("020406080");
	expect(stacks(container)).toEqual([
		[["up", "0%", "75%", "lavender 0.500", "peach 0.333", "sky 0.167"]],
		[["up", "0%", "93.75%", "lavender 0.667", "peach 0.333"]],
		[["up", "0%", "75%", "lavender 0.667", "sky 0.333"]],
	]);
});

test("negative parts of a stack hang below the zero line", () => {
	const data = [
		{ label: "Q1", values: { online: 30, shop: -10, market: 10 } },
		{ label: "Q2", values: { online: -5, shop: -15 } },
		{ label: "Q3", values: {} },
	];
	const { container } = render(<Chart {...channels} data={data} max={40} min={-40} variant="bar" stacked />);
	expect(stacks(container)).toEqual([
		[
			["up", "50%", "50%", "lavender 0.750", "sky 0.250"],
			["down", "37.5%", "12.5%", "peach 1.000"],
		],
		[["down", "25%", "25%", "lavender 0.250", "peach 0.750"]],
		[],
	]);
});

/** Column and end of the gap in each bar that goes on beyond the scale, per sample. */
const cuts = (root: HTMLElement) =>
	Array.from(root.querySelectorAll(".baui-chart-bars > div"), (slot) =>
		Array.from(
			slot.querySelectorAll<HTMLElement>(":scope > .baui-chart-cut"),
			({ dataset, style }) => `${style.gridColumn} ${dataset["down"] === "true" ? "down" : "up"}`,
		),
	);

test("only a bar below zero points down", () => {
	const data = [50, 0, -50].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} min={-200} variant="bar" />);
	const directions = Array.from(
		container.querySelectorAll<HTMLElement>(".baui-chart-bars .baui-chart-fill"),
		({ dataset }) => dataset["down"],
	);
	expect(directions).toEqual(["false", "false", "true"]);
});

test("a slanted gap marks each bar beyond the scale, at either end", () => {
	const data = [
		{ label: "Sat", value: 300, comparison: 200 },
		{ label: "Sun", value: -120, comparison: 260 },
		{ label: "Mon", value: -100, comparison: null },
	];
	const chart = { ...unscaled, comparisonLabel: "Last week", data, max: 200, min: -100, variant: "bar" as const };
	const { container, rerender } = render(<Chart {...chart} />);
	expect(cuts(container), "Bars that end at the edge have none").toEqual([["1 up"], ["1 down", "2 up"], []]);
	expect(container.querySelectorAll(".baui-chart-fill")).toHaveLength(5);
	rerender(<Chart {...unscaled} data={[{ label: "Sat", value: 0.1 + 0.2 }]} variant="bar" />);
	expect(cuts(container), "Rounding noise is no overshoot").toEqual([[]]);
});

test("a stack is cut off once, by its total", () => {
	const data = [
		{ label: "Q1", values: { online: 30, shop: -30, market: 20 } },
		{ label: "Q2", values: { online: 20, shop: -20, market: 20 } },
	];
	const { container } = render(<Chart {...channels} data={data} max={40} min={-20} variant="bar" stacked />);
	expect(cuts(container)).toEqual([["1 up", "1 down"], []]);
});
