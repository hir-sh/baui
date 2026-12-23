import { render, screen } from "@testing-library/react";
import { channels, labels, series, unscaled } from "@tests/chartData";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import Chart from "./Chart";

const axis = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-axis div"), ({ style, textContent }) => [
		textContent,
		style.insetBlockEnd,
	]);
const samples = (...values: (number | null)[]) => values.map((value, index) => ({ label: String(index), value }));

test.each([
	[0, 0],
	[-3, -4],
	[0, Infinity],
	[NaN, 3],
])("rejects an unusable scale %s to %s", (min, max) => {
	expect(() => renderToStaticMarkup(<Chart {...series} max={max} min={min} />)).toThrow(
		/^Chart requires a finite scale with min < max$/u,
	);
});

test.each([
	[1, 200],
	[-5, -1],
])("bars reject a scale from %s to %s, because their length is the amount", (min, max) => {
	expect(() => renderToStaticMarkup(<Chart {...series} max={max} min={min} variant="bar" />)).toThrow(
		/^Chart requires a finite scale with min < max that includes zero$/u,
	);
});

test.each([
	["round thousands", [5240, 3100], ["0", "1500", "3000", "4500", "6000"]],
	["whole steps for small counts", [1, 2, 0], ["0", "1", "2"]],
	["fractions without rounding noise", [0.3, 0.1], ["0", "0.1", "0.2", "0.3"]],
	["quarters", [99.9, 0.5], ["0", "25", "50", "75", "100"]],
	["negative and positive values", [-25, 100], ["-50", "0", "50", "100"]],
	["a negative-only period", [-25, 0], ["-30", "-20", "-10", "0"]],
	["nothing but zeros", [0, 0], ["0", "1"]],
	["nothing but gaps", [null, null], ["0", "1"]],
])("works out the scale for %s", (_, values, expected) => {
	const { container } = render(<Chart {...unscaled} data={samples(...values)} />);
	const ticks = axis(container);
	expect(ticks.map(([label]) => label)).toEqual(expected);
	expect(ticks.at(0)?.[1]).toBe("0%");
	expect(ticks.at(-1)?.[1]).toBe("100%");
});

test("the worked out scale holds the comparison too and formats its labels", () => {
	const data = [{ label: "A", value: 10, comparison: 70 }];
	const chart = { ...unscaled, comparisonLabel: "Before", data, formatValue: (n: number) => `${String(n)} W` };
	const { container, rerender } = render(<Chart {...chart} />);
	expect(axis(container)).toEqual([
		["0 W", "0%"],
		["20 W", "25%"],
		["40 W", "50%"],
		["60 W", "75%"],
		["80 W", "100%"],
	]);
	const graph = container.querySelector<HTMLElement>(".baui-chart-graph");
	expect(graph?.style.getPropertyValue("--baui-chart-labels"), "Room for the longest label").toBe("3.5ch");
	rerender(<Chart {...chart} formatTick={(n) => `${String(n / 10)} daW`} yTicks={["ignored without max"]} />);
	expect(axis(container).map(([label]) => label)).toEqual(["0 daW", "2 daW", "4 daW", "6 daW", "8 daW"]);
	expect(graph?.style.getPropertyValue("--baui-chart-labels")).toBe("4.5ch");
});

test("given bounds stay as they are, with round labels between them", () => {
	const { container, rerender } = render(<Chart {...unscaled} data={samples(10)} max={5000} />);
	expect(axis(container)).toEqual([
		["0", "0%"],
		["1500", "30%"],
		["3000", "60%"],
		["4500", "90%"],
	]);
	rerender(<Chart {...unscaled} data={samples(-10)} min={-50} />);
	expect(axis(container)).toEqual([
		["-45", "10%"],
		["-30", "40%"],
		["-15", "70%"],
		["0", "100%"],
	]);
	rerender(<Chart {...labels} data={samples(-10, 40)} />);
	expect(axis(container), "Named labels start at zero").toEqual([
		["0 W", "0%"],
		["100 W", "50%"],
		["200 W", "100%"],
	]);
	rerender(<Chart {...labels} data={samples(10)} yTicks={["Start"]} />);
	expect(axis(container)).toEqual([["Start", "0%"]]);
	rerender(<Chart {...labels} data={samples(10)} yTicks={[]} />);
	expect(axis(container)).toEqual([]);
	const graph = container.querySelector<HTMLElement>(".baui-chart-graph");
	expect(graph?.style.getPropertyValue("--baui-chart-labels"), "Without labels the plot keeps its edges").toBe("0ch");
});

test("a line can start above zero and then leaves out the fill", () => {
	const { container, rerender } = render(<Chart {...unscaled} data={samples(99.5, 99.9)} min={99} />);
	expect(axis(container).map(([label]) => label)).toEqual(["99", "99.25", "99.5", "99.75", "100"]);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute("d", expect.stringMatching(/^M0 50 /u));
	expect(container.querySelector("path[fill]")).toBeNull();
	expect(container.querySelector(".baui-chart-zero")).toBeNull();
	rerender(<Chart {...unscaled} data={samples(0.995)} max={1} min={0.99} />);
	expect(axis(container).map(([label]) => label)).toEqual(["0.99", "0.9925", "0.995", "0.9975", "1"]);
	rerender(<Chart {...unscaled} data={samples(95, 96)} min={99} />);
	expect(axis(container), "Live data can fall below the given minimum").toEqual([
		["99", "0%"],
		["100", "100%"],
	]);
	rerender(<Chart {...unscaled} data={samples(-9, -8)} max={-5} min={-10} />);
	expect(container.querySelector("path[fill]")).toBeNull();
	expect(container.querySelector(".baui-chart-zero")).toBeNull();
});

test("names the figure with the summary and keeps native attributes, refs and styling", () => {
	const ref = createRef<HTMLElement>();
	render(<Chart {...series} ref={ref} className="panel" dir="rtl" overview />);
	const figure = screen.getByRole("figure", { name: series.summary });
	expect(figure).toBe(ref.current);
	expect(figure).toHaveClass("baui-chart", "panel");
	expect(figure).toHaveAttribute("dir", "rtl");
	expect(figure).toHaveAttribute("data-variant", "line");
	expect(figure).toHaveAttribute("data-overview", "true");
	const plot = figure.querySelector(".baui-chart-graph .baui-chart-plot");
	expect(plot?.querySelector(".baui-chart-zero")).toBeNull();
	expect(figure.querySelector("figcaption")).toBeNull();
	const layers = plot?.querySelector(".baui-chart-layers");
	expect(layers).toHaveAttribute("aria-hidden", "true");
	expect(layers?.querySelector(".baui-chart-axis")).toHaveTextContent("0 W100 W200 W");
	expect(figure.querySelector(".baui-chart-ticks")).toHaveAttribute("aria-hidden", "true");
	expect(layers?.querySelectorAll(".baui-chart-axis [data-base=true]")).toHaveLength(1);
	expect(plot?.querySelector(".baui-chart-readout")).toBeNull();
	expect(plot).toContainElement(screen.getByRole("slider", { name: series.valueLabel }));
});

test("places only selected ticks at sample positions or at grouped bar centers", () => {
	const { container, rerender } = render(<Chart {...series} />);
	const positions = () =>
		Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-ticks span"), (node) => [
			node.textContent,
			node.dataset["tick"],
			node.style.insetInlineStart,
		]);
	expect(positions()).toEqual([
		["Mon", "major", "0%"],
		["Wed", "minor", "50%"],
		["Fri", "major", "100%"],
	]);
	rerender(<Chart {...series} variant="bar" />);
	expect(positions()).toEqual([
		["Mon", "major", "10%"],
		["Wed", "minor", "50%"],
		["Fri", "major", "90%"],
	]);
	expect(screen.getByRole("figure")).toHaveAttribute("data-variant", "bar");
	expect(container.querySelector(".baui-chart-bars")).toBeInTheDocument();
});

test("centers the tick of a lone sample", () => {
	const { container } = render(<Chart {...labels} data={[{ label: "Fri", tick: "major", value: 0 }]} />);
	expect(container.querySelector(".baui-chart-ticks span")).toHaveStyle({ insetInlineStart: "50%" });
});

test("the scale holds every series, or every stack in both directions", () => {
	const { container, rerender } = render(<Chart {...channels} />);
	const top = () => axis(container).at(-1);
	expect(top(), "The largest amount is 50").toEqual(["60", "100%"]);
	rerender(<Chart {...channels} variant="bar" />);
	expect(top()).toEqual(["60", "100%"]);
	rerender(<Chart {...channels} variant="bar" stacked />);
	expect(top(), "The largest total is 75").toEqual(["80", "100%"]);
	rerender(<Chart {...channels} stacked />);
	expect(top(), "Lines stay apart").toEqual(["60", "100%"]);
	const data = [{ label: "Q1", values: { online: 30, shop: -10, market: -25 } }];
	rerender(<Chart {...channels} data={data} variant="bar" stacked />);
	expect(axis(container).map(([label]) => label)).toEqual(["-40", "-20", "0", "20", "40"]);
});

test("the legend names every series with a sample of its line or bar", () => {
	const { container, rerender } = render(<Chart {...channels} legend />);
	const caption = container.querySelector("figcaption");
	const names = Array.from(caption?.querySelectorAll("li") ?? [], ({ textContent }) => textContent);
	expect(names).toEqual(["Online store", "Shops", "Marketplace"]);
	expect(caption?.querySelectorAll("path")).toHaveLength(3);
	rerender(<Chart {...channels} variant="bar" legend />);
	expect(caption?.querySelectorAll("path")).toHaveLength(0);
	expect(caption?.querySelectorAll(".baui-chart-fill")).toHaveLength(3);
});

const scales = [{}, { max: 0 }, { max: Math.max() }, { max: 0, yTicks: ["0"] }, { min: 5, variant: "bar" as const }];

test.each(scales)("shows the caller's empty state instead of axes or a disclosure: %o", (scale) => {
	const { container, rerender } = render(<Chart {...unscaled} {...scale} data={[]} summary="No readings" />);
	expect(screen.getByRole("figure")).toHaveTextContent(/^No readings$/u);
	expect(screen.getByRole("figure").children).toHaveLength(0);
	rerender(<Chart {...unscaled} {...scale} data={[]} summary="Loading" aria-busy />);
	expect(container.querySelector(".baui-chart-wait")).toHaveTextContent("Loading");
});

test("short tick labels stand under the plot, and the full ones name the rows", () => {
	const data = [{ label: "Monday, December 4", tick: "major", tickLabel: "4", value: 3 }] as const;
	const { container } = render(<Chart {...unscaled} data={data} />);
	expect(container.querySelector(".baui-chart-ticks")).toHaveTextContent(/^4$/u);
	expect(screen.getByRole("rowheader", { hidden: true })).toHaveTextContent("Monday, December 4");
});

test("a loading chart holds its place with an empty grid", () => {
	const loading = <Chart {...unscaled} data={[]} summary="Loading power" aria-busy legend overview />;
	const { container, rerender } = render(loading);
	expect(container.querySelector(".baui-chart-wait")).toHaveTextContent("Loading power");
	expect(axis(container).map(([label]) => label)).toEqual(["", "", "", "", ""]);
	expect(container.querySelector("figcaption")).toHaveTextContent("Power");
	expect(container.querySelector("figure")).toHaveAttribute("data-overview", "true");
	expect(screen.queryByRole("slider")).toBeNull();
	expect(container.querySelector(".baui-chart-lines")).toBeNull();
	rerender(<Chart {...unscaled} aria-busy="true" data={samples(3)} />);
	expect(container.querySelector(".baui-chart-wait")).toBeNull();
	expect(container.querySelector(".baui-chart-lines")).toBeInTheDocument();
	rerender(<Chart {...unscaled} aria-busy={false} data={[]} />);
	expect(container.querySelector("figure")).toHaveTextContent(unscaled.summary);
	expect(container.querySelector(".baui-chart-graph")).toBeNull();
});

const limitLine = (container: HTMLElement) =>
	container.querySelector<HTMLElement>(".baui-chart-limit")?.style.insetBlockEnd;

test("a limit crosses the plot, and its note describes the slider", () => {
	const chart = <Chart {...unscaled} data={samples(10, 30)} formatValue={(n) => `${String(n)} W`} limit={60} />;
	const { container, rerender } = render(chart);
	expect(axis(container).at(-1), "The scale makes room for it").toEqual(["60 W", "100%"]);
	expect(limitLine(container)).toBe("100%");
	expect(container.querySelector("figcaption")).toHaveTextContent(/^60 W$/u);
	expect(screen.getByRole("slider")).toHaveAccessibleDescription("60 W");
	rerender(<Chart {...unscaled} data={samples(10, 30)} limit={15} limitLabel="Goal 15 W" legend />);
	expect(limitLine(container)).toBe("50%");
	expect(container.querySelector("figcaption")).toHaveTextContent(/^PowerGoal 15 W$/u);
	rerender(<Chart {...unscaled} data={samples(10)} limit={-50} max={100} min={0} />);
	expect(limitLine(container), "A limit beyond a fixed scale has only a note").toBeUndefined();
	expect(screen.getByRole("slider")).toHaveAccessibleDescription("-50");
	rerender(<Chart {...unscaled} data={samples(10)} limit={150} max={100} />);
	expect(limitLine(container)).toBeUndefined();
	rerender(<Chart {...unscaled} data={samples(10)} limit={0} max={100} />);
	expect(limitLine(container)).toBe("0%");
	rerender(<Chart {...unscaled} data={samples(10)} />);
	expect(container.querySelector("figcaption")).toBeNull();
	expect(screen.getByRole("slider")).not.toHaveAttribute("aria-describedby");
});
