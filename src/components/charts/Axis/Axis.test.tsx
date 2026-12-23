import { render } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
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
	expect(line).toHaveTextContent("Low");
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
