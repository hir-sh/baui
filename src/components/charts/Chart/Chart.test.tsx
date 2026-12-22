import { render, screen } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import Chart from "./Chart";

test.each([
	[0, 0],
	[-3, -4],
	[1, 5],
	[-5, -1],
	[0, Infinity],
	[NaN, 3],
])("rejects an unusable scale %s to %s", (min, max) => {
	expect(() => renderToStaticMarkup(<Chart {...series} max={max} min={min} />)).toThrow(
		"Chart requires a finite scale with min < max that includes zero",
	);
});

test("signed values share a zero line, including a negative-only period", () => {
	const data = [
		{ label: "A", value: -25 },
		{ label: "B", value: 0 },
	];
	const { container, rerender } = render(
		<Chart {...labels} data={data} max={0} min={-50} yTicks={["-50", "0"]} legend />,
	);
	expect(container.querySelector(".baui-chart-zero")).toHaveStyle({ insetBlockEnd: "100%" });
	expect(container.querySelector("figcaption")).toHaveTextContent(/^Power$/u);
	expect(container.querySelector("path[fill]")).toHaveAttribute("d", expect.stringMatching(/^M0 50 .*3 0 V0 H0Z$/u));
	rerender(
		<Chart
			{...series}
			data={[{ label: "C", value: 100, comparison: -50 }]}
			max={150}
			min={-50}
			variant="bar"
			legend
		/>,
	);
	expect(container.querySelector(".baui-chart-zero")).toHaveStyle({ insetBlockEnd: "25%" });
	expect(container.querySelector("figcaption")).toHaveTextContent("PowerPrevious week");
	const [positive, negative] = container.querySelectorAll("rect");
	expect(positive).toHaveAttribute("y", "25");
	expect(positive).toHaveAttribute("height", "50");
	expect(negative).toHaveAttribute("y", "75");
	expect(negative).toHaveAttribute("height", "25");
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
	expect(container.querySelector(".baui-chart-scrub")).toBeNull();
	expect(container.querySelector("rect")).toBeInTheDocument();
});

test("centers the tick of a lone sample", () => {
	const { container } = render(<Chart {...labels} data={[{ label: "Fri", tick: "major", value: 0 }]} />);
	expect(container.querySelector(".baui-chart-ticks span")).toHaveStyle({ insetInlineStart: "50%" });
});

test("shows the caller's empty state instead of axes or a disclosure", () => {
	render(<Chart {...labels} data={[]} summary="No readings" />);
	expect(screen.getByRole("figure")).toHaveTextContent(/^No readings$/u);
	expect(screen.getByRole("figure").children).toHaveLength(0);
});
