import { fireEvent, render, screen } from "@testing-library/react";
import { channels, labels, series, unscaled } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

test("places the readout and the filled line on the same seven-day scale", () => {
	const data = [3100, 4230, 3680, 5240, 4150, 4550, 4936].map((value, index) => ({ label: String(index), value }));
	const { container } = render(<Chart {...labels} data={data} max={6000} peakIndex={3} overview />);
	expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 780 240");
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute(
		"d",
		expect.stringContaining("M0 116 C43.3333 89.73 86.6667 70.80 130"),
	);
	expect(container.querySelector("path[fill]")).toHaveAttribute("d", expect.stringContaining("780 42.56 V240 H0Z"));
	fireEvent.focus(screen.getByRole("slider"));
	expect(container.querySelector(".baui-chart-dot")).toHaveStyle({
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

test("a constant series stays horizontal without invalid tangents", () => {
	const data = ["Mon", "Tue", "Wed"].map((label) => ({ label, value: 100 }));
	const { container } = render(<Chart {...labels} data={data} />);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute("d", "M0 50 C1 50 2 50 3 50 C4 50 5 50 6 50");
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
		expect(top).toHaveAttribute("stop-color", "var(--baui-chart-main, var(--baui-primary))");
		expect(top).toHaveAttribute("stop-opacity", ".24");
		expect(bottom).toHaveAttribute("stop-color", "var(--baui-chart-main, var(--baui-primary))");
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
	expect(container.querySelector("path")).toHaveAttribute("data-dots", "true");
	rerender(<Chart {...labels} data={[first, { label: "Sun", value: 160 }]} />);
	expect(container.querySelector(".baui-chart-line")).toHaveAttribute("d", "M0 80 C1 60 2 40 3 20");
	expect(container.querySelector("[data-dots]")).toBeNull();
});

const paths = (container: HTMLElement, selector: string) =>
	Array.from(container.querySelectorAll(selector), (path) => path.getAttribute("d"));

test("a missing value breaks the line and the fill, and a reading between two gaps stays as a dot", () => {
	const values = [20, 40, null, 60, undefined, NaN, 80, 100];
	const data = values.map((value, index) => ({ label: String(index), value: value ?? null }));
	const { container } = render(<Chart {...labels} data={data} max={100} yTicks={["0", "100"]} />);
	expect(container.querySelector("svg")).toHaveAttribute("viewBox", "0 0 21 100");
	expect(paths(container, "[data-gap]"), "A dotted line bridges each gap").toEqual(["M3 60 L9 40 M9 40 L18 20"]);
	expect(paths(container, ".baui-chart-line:not([data-gap])")).toEqual([
		expect.stringMatching(/^M0 80 C1 73\.3\d* 2 66\.6\d* 3 60$/u),
		expect.stringMatching(/^M18 20 C19 13\.3\d* 20 6\.6\d* 21 0$/u),
		"M9 40h0",
	]);
	expect(paths(container, ".baui-chart-line[data-dots=true]")).toEqual(["M9 40h0"]);
	expect(paths(container, "path[fill]"), "Each stretch closes at its own ends").toEqual([
		expect.stringMatching(/^M0 80 .* 3 60 V100 H0Z M18 20 .* 21 0 V100 H18Z$/u),
	]);
});

test("readings beyond the scale stay as dots at the edge, while their line is cut off", () => {
	const data = [50, 300, -20, 0, 100].map((value, index) => ({ label: String(index), value, comparison: value / 5 }));
	const { container } = render(<Chart {...labels} comparisonLabel="Last week" data={data} max={100} />);
	expect(paths(container, "[data-dots=true]")).toEqual(["M6 100h0", "M3 0h0 M6 100h0"]);
	expect(container.querySelector(".baui-chart-comparison[data-dots]")).toHaveAttribute("d", "M6 100h0");
	const clip = container.querySelector("clipPath");
	expect(container.querySelector("g")).toHaveAttribute("clip-path", `url(#${clip?.id ?? ""})`);
	expect(clip?.id).not.toBe(container.querySelector("linearGradient")?.id);
	const [x, y, width, height] = ["x", "y", "width", "height"].map((name) =>
		Number(clip?.querySelector("rect")?.getAttribute(name)),
	);
	expect({ x, y, width, height }, "Leaves half a stroke at the top and the bottom").toEqual({
		x: -12,
		y: -0.5,
		width: 36,
		height: 101,
	});
});

test("rounding noise does not put a peak beyond the scale", () => {
	const data = [0.1, 0.1 + 0.2, 0.2].map((value, index) => ({ label: String(index), value }));
	const { container } = render(<Chart {...unscaled} data={data} />);
	expect(paths(container, ".baui-chart-line")).toHaveLength(1);
	expect(container.querySelector("[data-dots]")).toBeNull();
});

test("a shorter comparison stays at its own dates", () => {
	const data = ["Mon", "Tue", "Wed", "Thu", "Fri"].map((label, index) => ({
		label,
		value: index < 2 ? 40 : null,
		comparison: index > 2 ? 100 : undefined,
	}));
	const { container } = render(<Chart {...labels} comparisonLabel="Last week" data={data} />);
	expect(paths(container, ".baui-chart-line")).toEqual(["M0 80 C1 80 2 80 3 80"]);
	expect(paths(container, ".baui-chart-comparison")).toEqual(["M9 50 C10 50 11 50 12 50"]);
});

test("draws several series in their own tones without a fill, the first one on top", () => {
	const { container } = render(<Chart {...channels} max={100} />);
	const lines = Array.from(container.querySelectorAll<SVGElement>(".baui-chart-line:not([data-gap])"), (path) => [
		path.dataset["tone"],
		path.getAttribute("d"),
	]);
	expect(lines).toEqual([
		["peach", expect.stringMatching(/^M0 80 C.* 100$/u)],
		["lavender", expect.stringMatching(/^M0 70 C.* 60$/u)],
		["sky", "M0 90h0 M6 80h0"],
	]);
	expect(container.querySelector("path[fill]")).toBeNull();
	expect(container.querySelector(".baui-chart-comparison")).toBeNull();
});
