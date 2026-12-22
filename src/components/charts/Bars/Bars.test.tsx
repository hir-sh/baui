import { render } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

const geometry = (root: HTMLElement) =>
	Array.from(root.querySelectorAll("rect"), (bar) =>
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
