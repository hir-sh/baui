import { render, screen } from "@testing-library/react";
import { axis, labels, samples, series, unscaled } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

import Axis from "./Axis";

test.each([
	[-1, undefined],
	[0, undefined],
	[40, "40%"],
	[100, "100%"],
	[101, undefined],
])("a zero line at %s is drawn once, inside the plot", (baseline, zero) => {
	const { container } = render(<Axis baseline={baseline} ticks={[{ label: "Low", level: 0 }]} />);
	expect(container.querySelector<HTMLElement>(".baui-chart-zero")?.style.insetBlockEnd).toBe(zero);
	expect(container.querySelector(".baui-chart-axis div")).toHaveStyle({ insetBlockEnd: "0%" });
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
	const [positive, negative] = container.querySelectorAll(".baui-chart-bars .baui-chart-fill");
	expect(positive).toHaveStyle({ insetBlockEnd: "25%", blockSize: "50%" });
	expect(negative).toHaveStyle({ insetBlockEnd: "0%", blockSize: "25%" });
});

/** The labels under the plot. Narrow charts leave the ones in brackets out. */
const ticks = (names: readonly string[], tick?: "major") => {
	const data = names.map((label, index) => ({ label, tick: index === 1 ? tick : undefined, value: index }));
	const { container, unmount } = render(<Chart {...unscaled} data={data} />);
	const found = Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-ticks span"), (node) =>
		node.dataset["tick"] === "major" ? node.textContent : `(${node.textContent})`,
	);
	unmount();
	return found;
};
const month = Array.from({ length: 31 }, (_, index) => `Dec ${String(index + 1)}`);

test("rows without a tick get evenly spaced labels, a few of them", () => {
	const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
	expect(ticks(week), "A week fits on a phone").toEqual(week);
	expect(ticks(month), "A month keeps every other label on a phone").toEqual([
		"Dec 1",
		"(Dec 7)",
		"Dec 13",
		"(Dec 19)",
		"Dec 25",
		"(Dec 31)",
	]);
	const long = ["Online store", "Marketplace", "Shops in train stations"];
	expect(ticks(long), "Long names wrap").toEqual(["Online store", "(Marketplace)", "Shops in train stations"]);
});

test("a row that asks for its label decides for all of them", () => {
	expect(ticks(month, "major")).toEqual(["Dec 2"]);
});

const bandEdges = (container: HTMLElement) => {
	const { insetBlockEnd, insetBlockStart } =
		container.querySelector<HTMLElement>(".baui-chart-range")?.style ?? ({} as Partial<CSSStyleDeclaration>);
	return [insetBlockEnd, insetBlockStart];
};

test("a range lies behind the values, makes room for itself and is part of the description", () => {
	const range = { from: 40, label: "Normal, 40 to 80", to: 80 };
	const { container, rerender } = render(<Chart {...unscaled} data={samples(10, 30)} range={range} />);
	expect(axis(container).at(-1)).toEqual(["80", "100%"]);
	expect(bandEdges(container)).toEqual(["50%", "0%"]);
	expect(container.querySelector("figcaption")).toHaveTextContent(/^Normal, 40 to 80$/u);
	expect(screen.getByRole("slider")).toHaveAccessibleDescription("Normal, 40 to 80");
	rerender(<Chart {...unscaled} data={samples(10)} limit={90} limitLabel="Too high" max={100} range={range} />);
	expect(screen.getByRole("slider")).toHaveAccessibleDescription("Too high Normal, 40 to 80");
	rerender(<Chart {...unscaled} data={samples(10)} max={60} min={50} range={range} />);
	expect(bandEdges(container), "It ends at the edges of a fixed scale").toEqual(["0%", "0%"]);
});
