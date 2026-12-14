import { render, screen } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
import { createRef } from "react";
import { expect, test } from "vitest";

import Chart from "./Chart";

test("names the figure with the summary and keeps native attributes, refs and styling", () => {
	const ref = createRef<HTMLElement>();
	render(<Chart {...series} ref={ref} className="panel" dir="rtl" overview />);
	const figure = screen.getByRole("figure", { name: series.summary });
	expect(figure).toBe(ref.current);
	expect(figure).toHaveClass("aui-chart", "panel");
	expect(figure).toHaveAttribute("dir", "rtl");
	expect(figure).toHaveAttribute("data-variant", "line");
	expect(figure).toHaveAttribute("data-overview", "true");
	const plot = figure.querySelector(".aui-chart-graph .aui-chart-plot");
	expect(plot?.parentElement).toHaveAttribute("aria-hidden", "true");
	expect(plot?.querySelector(".aui-chart-axis")).toHaveTextContent("0 W100 W200 W");
	const marker = plot?.querySelector(".aui-chart-peak");
	expect(marker).toHaveStyle({ insetBlockStart: "20%", insetBlockEnd: "0", insetInlineStart: "50%" });
	expect(marker).toHaveTextContent("160 W");
	expect(marker?.firstElementChild).not.toHaveAttribute("data-align");
});

test("places only selected ticks at sample positions or at grouped bar centers", () => {
	const { container, rerender } = render(<Chart {...series} />);
	const positions = () =>
		Array.from(container.querySelectorAll<HTMLElement>(".aui-chart-ticks span"), (node) => [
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
	expect(container.querySelector(".aui-chart-peak")).toBeNull();
	expect(container.querySelector("rect")).toBeInTheDocument();
});

test.each([
	[0, "start", "0%", "true"],
	[1, null, "20%", "false"],
	[4, null, "80%", "false"],
	[5, "end", "100%", "true"],
] as const)("keeps the peak label in bounds at sample %i", (peakIndex, alignment, x, raised) => {
	const data = [200, 176, 160, 80, 120, 190].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} peakIndex={peakIndex} />);
	expect(container.querySelector(".aui-chart-graph")).toHaveAttribute("data-raised", raised);
	const marker = container.querySelector(".aui-chart-peak");
	expect(marker).toHaveStyle({ insetInlineStart: x });
	expect(marker?.querySelector("b")?.getAttribute("data-align")).toBe(alignment);
});

test("centers a lone sample and omits an unspecified peak", () => {
	const { container } = render(<Chart {...labels} data={[{ label: "Fri", tick: "major", value: 0 }]} />);
	expect(container.querySelector(".aui-chart-ticks span")).toHaveStyle({ insetInlineStart: "50%" });
	expect(container.querySelector(".aui-chart-peak")).toBeNull();
});

test("shows the caller's empty state instead of axes or a disclosure", () => {
	render(<Chart {...labels} data={[]} summary="No readings" />);
	expect(screen.getByRole("figure")).toHaveTextContent(/^No readings$/u);
	expect(screen.getByRole("figure").children).toHaveLength(0);
});
