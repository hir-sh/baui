import { render } from "@testing-library/react";
import { labels, series, unscaled } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

import Axis from "./Axis";

test.each([
	[-1, undefined, "true"],
	[0, undefined, "true"],
	[40, "40%", "false"],
	[100, "100%", "false"],
	[101, undefined, "false"],
])("a zero line at %s is drawn once, inside the plot", (baseline, zero, base) => {
	const { container } = render(<Axis baseline={baseline} ticks={[{ label: "Low", level: 0 }]} />);
	expect(container.querySelector<HTMLElement>(".baui-chart-zero")?.style.insetBlockEnd).toBe(zero);
	const line = container.querySelector<HTMLElement>(".baui-chart-axis div");
	expect(line).toHaveAttribute("data-base", base);
	expect(line).toHaveStyle({ insetBlockEnd: "0%" });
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
	expect(container.querySelector("[data-base=true]"), "The base is dashed when zero sits above it").toBeNull();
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

test("rows without a tick get evenly spaced labels, as many as fit", () => {
	const week = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
	expect(ticks(week), "A week fits on a phone").toEqual(week);
	expect(ticks(month), "A month keeps every other label on a phone").toEqual([
		"Dec 1",
		"(Dec 5)",
		"Dec 9",
		"(Dec 13)",
		"Dec 17",
		"(Dec 21)",
		"Dec 25",
		"(Dec 29)",
	]);
	const long = ["Online store", "Marketplace", "Shops in train stations"];
	expect(ticks(long), "Long names wrap").toEqual(["Online store", "(Marketplace)", "Shops in train stations"]);
});

test("a row that asks for its label decides for all of them", () => {
	expect(ticks(month, "major")).toEqual(["Dec 2"]);
});
