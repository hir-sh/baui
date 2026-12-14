import { render } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

test("places the overview peak and the filled line on the same seven-day scale", () => {
	const data = [3100, 4230, 3680, 5240, 4150, 4550, 4936].map((value, index) => ({ label: String(index), value }));
	const { container } = render(<Chart {...labels} data={data} max={6000} peakIndex={3} overview />);
	expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 780 240");
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute(
		"d",
		expect.stringContaining("M0 116 C43.3333 89.73 86.6667 70.80 130"),
	);
	expect(container.querySelector("path[fill]")).toHaveAttribute("d", expect.stringContaining("780 42.56 V240 H0Z"));
	expect(container.querySelector(".baui-chart-peak")).toHaveStyle({
		insetInlineStart: "50%",
		insetBlockStart: "12.667%",
	});
});

test("draws a monotone cubic through every point with a flat plateau and a closed area", () => {
	const { container } = render(<Chart {...series} />);
	const svg = container.querySelector("svg");
	expect(svg).toHaveAttribute("viewBox", "0 0 12 100");
	expect(svg).toHaveAttribute("preserveAspectRatio", "none");
	const line = "M0 80 C1 70 2 60 3 50 C4 40 5 20 6 20 C7 20 8 80 9 80 C10 80 11 80 12 80";
	expect(svg?.querySelector(".baui-chart-line")).toHaveAttribute("d", line);
	expect(svg?.querySelector("path[fill]")).toHaveAttribute("d", `${line} V100 H0Z`);
	expect(svg?.querySelector(".baui-chart-comparison")).toHaveAttribute(
		"d",
		"M0 90 C1 90 2 82.5 3 75 C4 67.5 5 30 6 30 C7 30 8 37.142857142857146 9 45 C10 52.857142857142854 11 75 12 100",
	);
});

test("a constant series stays horizontal without a peak or invalid tangents", () => {
	const data = ["Mon", "Tue", "Wed"].map((label) => ({ label, value: 100 }));
	const { container } = render(<Chart {...labels} data={data} />);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute("d", "M0 50 C1 50 2 50 3 50 C4 50 5 50 6 50");
	expect(container.querySelector(".baui-chart-peak")).toBeNull();
});

test("each area references its own vertical gradient", () => {
	const { container } = render(
		<>
			<Chart {...series} />
			<Chart {...series} />
		</>,
	);
	const ids = new Set<string>();
	for (const svg of container.querySelectorAll("svg")) {
		const gradient = svg.querySelector("linearGradient");
		expect(gradient).toHaveAttribute("x2", "0");
		expect(gradient).toHaveAttribute("y2", "1");
		const id = gradient?.id ?? "";
		ids.add(id);
		expect(svg.querySelector("path")).toHaveAttribute("fill", `url(#${id})`);
		const [top, bottom] = svg.querySelectorAll("stop");
		expect(top).toHaveAttribute("stop-color", "var(--baui-primary)");
		expect(top).toHaveAttribute("stop-opacity", ".24");
		expect(bottom).toHaveAttribute("stop-color", "var(--baui-primary)");
		expect(bottom).toHaveAttribute("stop-opacity", ".015");
		expect(bottom).toHaveAttribute("offset", "1");
	}
	expect(ids.size).toBe(2);
});

test("clamps both ends at sharp turns and steep changes", () => {
	const data = [20, 26, 80, 74].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} />);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute(
		"d",
		"M0 90 C1 90 2 88.8 3 87 C4 85.2 5 60 6 60 C7 60 8 60 9 63",
	);
});

test("shows an isolated dot without a fill and joins two samples with a straight segment", () => {
	const first = { label: "Sat", value: 40 };
	const { container, rerender } = render(<Chart {...labels} data={[first]} />);
	expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 3 100");
	expect(container.querySelectorAll("path")).toHaveLength(1);
	expect(container.querySelector("path")).toHaveAttribute("d", "M1.5 80h0");
	rerender(<Chart {...labels} data={[first, { label: "Sun", value: 160 }]} />);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute("d", "M0 80 C1 60 2 40 3 20");
});
