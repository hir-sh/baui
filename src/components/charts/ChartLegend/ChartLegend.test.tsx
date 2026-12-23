import { render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import { seriesTones } from "@/shared/series";

import ChartLegend from "./ChartLegend";

const tones = () =>
	screen.getAllByRole("listitem").map((item) => item.querySelector<HTMLElement>("[data-tone]")?.dataset["tone"]);

test("lists a value and its comparison with samples that assistive technology skips", () => {
	const { container, rerender } = render(<ChartLegend comparisonLabel="Last week" valueLabel="This week" />);
	const names = () => screen.getAllByRole("listitem").map(({ textContent }) => textContent);
	expect(names()).toEqual(["This week", "Last week"]);
	for (const sample of container.querySelectorAll(".baui-chart-swatch")) {
		expect(sample).toHaveAttribute("aria-hidden", "true");
	}
	const [line, comparison] = container.querySelectorAll("path");
	expect(line).toHaveClass("baui-chart-line", { exact: true });
	expect(comparison).toHaveClass("baui-chart-comparison", { exact: true });
	rerender(<ChartLegend comparisonLabel="Last week" valueLabel="This week" variant="bar" />);
	const [bar, before] = container.querySelectorAll(".baui-chart-fill");
	expect(bar).toHaveAttribute("data-comparison", "false");
	expect(before).toHaveAttribute("data-comparison", "true");
	rerender(<ChartLegend valueLabel="This week" />);
	expect(names()).toEqual(["This week"]);
});

test("series without a tone take the next free one, so no two look alike", () => {
	const series = ["Online", "Shops", "Phone", "Other"].map((label) => ({ key: label, label }));
	const { rerender } = render(<ChartLegend series={series} />);
	expect(tones()).toEqual(["lavender", "amber", "indigo", "pink"]);
	const [online, shops, phone, other] = series;
	if (!online || !shops || !phone || !other) {
		throw new Error("The legend needs four series");
	}
	rerender(<ChartLegend series={[online, { ...shops, tone: "indigo" }, phone, { ...other, tone: "lavender" }]} />);
	expect(tones()).toEqual(["amber", "indigo", "pink", "lavender"]);
	const many = Array.from({ length: 13 }, (_, index) => ({ key: String(index), label: String(index) }));
	rerender(<ChartLegend series={many} variant="bar" />);
	expect(new Set(tones()).size, "Every tone has its turn").toBe(12);
	expect(tones(), "Starts over past twelve").toEqual([...seriesTones, "lavender"]);
	const claimed = seriesTones.map((tone) => ({ key: tone, label: tone, tone }));
	rerender(<ChartLegend series={[...claimed, { key: "comparison", label: "Partners" }]} />);
	expect(tones().at(-1), "Starts over when the caller has claimed all twelve").toBe("lavender");
});

test("passes native attributes, a ref and styling to the list", () => {
	const ref = createRef<HTMLUListElement>();
	render(<ChartLegend ref={ref} aria-label="Series" className="wide" id="key" valueLabel="Orders" variant="bar" />);
	const list = screen.getByRole("list", { name: "Series" });
	expect(list).toBe(ref.current);
	expect(list).toHaveClass("baui-chart-key", "wide");
	expect(list).toHaveAttribute("data-variant", "bar");
	expect(list).toHaveAttribute("id", "key");
	expect(within(list).getAllByRole("listitem")).toHaveLength(1);
});
