import { render, screen } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import Sparkline from "./Sparkline";

const paths = (container: HTMLElement) =>
	Array.from(container.querySelectorAll("path"), (path) => path.getAttribute("d"));

test("draws the values from the lowest to the highest and marks the latest", () => {
	const ref = createRef<SVGSVGElement>();
	const { container } = render(
		<Sparkline ref={ref} className="trend" label="Up from 10 to 30" tone="success" values={[10, 20, 30]} />,
	);
	const line = screen.getByRole("img", { name: "Up from 10 to 30" });
	expect(ref.current).toBe(line);
	expect(line).toHaveClass("baui-sparkline", "trend");
	expect(line).toHaveAttribute("data-tone", "success");
	expect(line).toHaveAttribute("viewBox", "0 0 6 100");
	expect(line).toHaveAttribute("preserveAspectRatio", "none");
	const [curve, dots] = paths(container);
	expect(curve).toMatch(/^M0 100 C.* 3 50 C.* 6 0$/u);
	expect(dots).toBe("M6 0h0");
});

test("breaks at a missing value and keeps a lone one as a dot", () => {
	const { container } = render(<Sparkline label="Mostly closed" values={[0, 4, null, 2, null]} />);
	const [curve, dots] = paths(container);
	expect(curve).toMatch(/^M0 100 C.* 3 0 M9 50$/u);
	expect(dots).toBe("M9 50h0");
	expect(screen.getByRole("img")).not.toHaveAttribute("data-tone");
});

test("keeps a lone value before the latest one as a dot too", () => {
	const { container } = render(<Sparkline label="Open again" values={[4, null, 0, null, 2, 4]} />);
	expect(paths(container)[1]).toBe("M0 0h0 M6 100h0 M15 0h0");
});

test.each([
	["a value that never changes", [7, 7], "M0 50 C1 50 2 50 3 50", "M3 50h0"],
	["a single value", [7], "M1.5 50", "M1.5 50h0"],
	["no value", [null], "", ""],
	["no data", [], "", ""],
])("runs through the middle for %s", (_, values, line, dots) => {
	const { container } = render(<Sparkline label="Flat" values={values} />);
	expect(paths(container)).toEqual([line, dots]);
});
