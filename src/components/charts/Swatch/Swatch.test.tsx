import { render } from "@testing-library/react";
import { expect, test } from "vitest";

import Swatch from "./Swatch";

const sample = (root: HTMLElement) => root.querySelector(".baui-chart-swatch");

test("shows a piece of the line, in the look of the plot", () => {
	const { container, rerender } = render(<Swatch bars={false} entry={{ key: "value", name: "Power" }} />);
	expect(sample(container)?.tagName).toBe("svg");
	expect(sample(container)).toHaveAttribute("aria-hidden", "true");
	const line = container.querySelector("path");
	expect(line).toHaveClass("baui-chart-line", { exact: true });
	expect(line).not.toHaveAttribute("data-tone");
	rerender(<Swatch bars={false} entry={{ key: "comparison", name: "Previous week" }} />);
	expect(line).toHaveClass("baui-chart-comparison", { exact: true });
	rerender(<Swatch bars={false} entry={{ key: "comparison", name: "Online", tone: "sky" }} />);
	expect(line, "A key of the caller has no meaning").toHaveClass("baui-chart-line", { exact: true });
	expect(line).toHaveAttribute("data-tone", "sky");
});

test("shows a piece of the bar, in the look of the plot", () => {
	const { container, rerender } = render(<Swatch entry={{ key: "value", name: "Power" }} bars />);
	expect(sample(container)?.tagName).toBe("SPAN");
	expect(sample(container)).toHaveClass("baui-chart-fill");
	expect(sample(container)).toHaveAttribute("aria-hidden", "true");
	expect(sample(container)).toHaveAttribute("data-comparison", "false");
	rerender(<Swatch entry={{ key: "comparison", name: "Previous week" }} bars />);
	expect(sample(container)).toHaveAttribute("data-comparison", "true");
	rerender(<Swatch entry={{ key: "shop", name: "Shops", tone: "mint" }} bars />);
	expect(sample(container)).toHaveAttribute("data-comparison", "false");
	expect(sample(container)).toHaveAttribute("data-tone", "mint");
});
