import { render } from "@testing-library/react";
import { labels, series, unscaled } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

const geometry = (root: HTMLElement) =>
	Array.from(root.querySelectorAll(".baui-chart-bars rect"), (bar) =>
		["x", "y", "width", "height", "rx", "ry", "fill"].map((name) => bar.getAttribute(name)),
	);

test("groups two bars per period with a common baseline and includes a zero amount", () => {
	const { container } = render(<Chart {...series} data={series.data.slice(-2)} variant="bar" />);
	expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 200 100");
	expect(container.querySelector("svg")).toHaveAttribute("preserveAspectRatio", "none");
	expect(geometry(container)).toEqual([
		["20", "80", "28", "20", "9", "2", "var(--baui-primary)"],
		["52", "45", "28", "55", "9", "2", "var(--baui-secondary)"],
		["120", "80", "28", "20", "9", "2", "var(--baui-primary)"],
		["152", "100", "28", "0", "9", "2", "var(--baui-secondary)"],
	]);
});

test("centers a single series in wider columns", () => {
	const data = [
		{ label: "Sat", value: 200 },
		{ label: "Sun", value: 75 },
	];
	const { container } = render(<Chart {...labels} data={data} variant="bar" />);
	expect(geometry(container)).toEqual([
		["25", "0", "50", "100", "9", "2", "var(--baui-primary)"],
		["125", "62.5", "50", "37.5", "9", "2", "var(--baui-primary)"],
	]);
});

test("keeps grouped bars and the phone trend aligned with their own overview ticks", () => {
	const { container } = render(<Chart {...series} variant="bar" overview />);
	const bars = container.querySelector(".baui-chart-bars");
	expect(bars).toHaveAttribute("viewBox", "0 0 780 240");
	expect(geometry(container).slice(0, 2)).toEqual([
		["28.08", "192", "47.92", "48", "5", "5", "var(--baui-primary)"],
		["78", "216", "47.92", "24", "5", "5", "var(--baui-secondary)"],
	]);
	expect(bars?.querySelector("g:last-child rect:last-child")).toHaveAttribute("x", "702");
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
	expect(container.querySelector(".baui-chart-scrub")).toBeNull();
});

test("leaves room between both bars in each slot of a two-week overview", () => {
	const data = Array.from({ length: 14 }, (_, index) => ({ label: String(index), value: 160, comparison: 40 }));
	const { container } = render(<Chart {...series} data={data} variant="bar" overview />);
	expect(geometry(container).slice(-2)).toEqual([
		["734.314", "48", "15.8286", "192", "5", "5", "var(--baui-primary)"],
		["752.143", "192", "15.8286", "48", "5", "5", "var(--baui-secondary)"],
	]);
});

test("leaves out the bar of a missing value and keeps the others in their places", () => {
	const data = [
		{ label: "Sat", value: null, comparison: 100 },
		{ label: "Sun", value: 200, comparison: null },
		{ label: "Mon", value: 50 },
	];
	const { container } = render(<Chart {...series} data={data} variant="bar" />);
	expect(geometry(container)).toEqual([
		["52", "50", "28", "50", "9", "2", "var(--baui-secondary)"],
		["120", "0", "28", "100", "9", "2", "var(--baui-primary)"],
		["220", "75", "28", "25", "9", "2", "var(--baui-primary)"],
	]);
});

test("a slanted gap marks each bar beyond the scale, at either end", () => {
	const data = [
		{ label: "Sat", value: 300, comparison: 200 },
		{ label: "Sun", value: -120, comparison: 260 },
		{ label: "Mon", value: -100, comparison: null },
	];
	const cuts = (container: HTMLElement) =>
		Array.from(container.querySelectorAll(".baui-chart-cut"), (path) => path.getAttribute("d"));
	const chart = { ...unscaled, comparisonLabel: "Last week", data, max: 200, min: -100, variant: "bar" as const };
	const { container, rerender } = render(<Chart {...chart} />);
	expect(cuts(container), "Bars that end at the edge have none").toEqual([
		"M20 6L48 3",
		"M120 94L148 97",
		"M152 6L180 3",
	]);
	expect(container.querySelectorAll("rect")).toHaveLength(5);
	rerender(<Chart {...chart} data={[{ label: "Sat", value: 300 }]} overview />);
	expect(cuts(container)).toEqual(["M140.4 14.4L388 7.2"]);
	rerender(<Chart {...unscaled} data={[{ label: "Sat", value: 0.1 + 0.2 }]} variant="bar" />);
	expect(cuts(container), "Rounding noise is no overshoot").toEqual([]);
});
