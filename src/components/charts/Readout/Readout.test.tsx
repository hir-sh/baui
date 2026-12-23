import { act, fireEvent, render, screen } from "@testing-library/react";
import { labels, series } from "@tests/chartData";
import { expect, test } from "vitest";

import Chart from "@/components/charts/Chart";

const readout = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-readout");
const guide = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-guide");
const dots = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-dot"), ({ style }) => [
		style.insetInlineStart,
		style.insetBlockStart,
	]);
const rows = (container: HTMLElement) =>
	Array.from(container.querySelectorAll(".baui-tooltip > span > span"), ({ textContent }) => textContent);
const zones = (container: HTMLElement) => Array.from(container.querySelectorAll(".baui-chart-scrub > span"));

test("shows nothing at rest, then the point under the pointer until it leaves the plot", () => {
	const { container } = render(<Chart {...series} />);
	const scrub = container.querySelector(".baui-chart-scrub");
	expect(scrub?.tagName).toBe("LABEL");
	expect(scrub).toHaveStyle({ gridTemplateColumns: "1fr 2fr 2fr 2fr 1fr" });
	expect(readout(container)).toBeNull();
	const [, tuesday, wednesday] = zones(container);
	fireEvent.pointerEnter(tuesday ?? document.body);
	const marker = readout(container);
	expect(marker).toHaveAttribute("aria-hidden", "true");
	expect(scrub?.nextElementSibling, "The readout paints above the focus ring").toBe(marker);
	expect(guide(container)).toHaveStyle({ insetInlineStart: "25%", insetBlockStart: "0" });
	expect(dots(container)).toEqual([
		["25%", "50%"],
		["25%", "75%"],
	]);
	expect(rows(container)).toEqual(["Tue", "Power", "100 W", "Previous week", "50 W"]);
	fireEvent.pointerEnter(wednesday ?? document.body);
	expect(rows(container)).toEqual(["Wed", "Power", "160 W", "Previous week", "140 W"]);
	fireEvent.pointerLeave(scrub ?? document.body);
	expect(readout(container)).toBeNull();
});

test("the slider starts on peakIndex, moves the readout and hides it when focus leaves", () => {
	const { container } = render(<Chart {...series} />);
	const slider = screen.getByRole("slider", { name: series.valueLabel });
	expect(slider).toHaveClass("baui-sr");
	expect(slider).toHaveAttribute("min", "0");
	expect(slider).toHaveAttribute("max", "4");
	expect(slider).toHaveAttribute("step", "1");
	expect(slider).toHaveValue("2");
	expect(slider).toHaveAttribute("aria-valuetext", "Wed 160 W, Previous week 140 W");
	fireEvent.focus(slider);
	expect(readout(container)).toHaveTextContent(/^Wed/u);
	fireEvent.change(slider, { target: { value: "4" } });
	expect(slider).toHaveAttribute("aria-valuetext", "Fri 40 W, Previous week 0 W");
	expect(guide(container)).toHaveStyle({ insetInlineStart: "100%" });
	fireEvent.pointerEnter(zones(container)[1] ?? document.body);
	expect(readout(container)).toHaveTextContent(/^Tue/u);
	fireEvent.pointerLeave(container.querySelector(".baui-chart-scrub") ?? document.body);
	expect(readout(container)).toHaveTextContent(/^Fri/u);
	fireEvent.blur(slider);
	expect(readout(container)).toBeNull();
});

test("a press picks the point under it for the slider", () => {
	const { container } = render(<Chart {...series} />);
	fireEvent.pointerDown(zones(container)[3] ?? document.body);
	expect(readout(container)).toBeNull();
	const slider = screen.getByRole("slider");
	expect(slider).toHaveValue("3");
	fireEvent.focus(slider);
	expect(readout(container)).toHaveTextContent(/^Thu/u);
});

test("the keyboard takes over from a resting pointer, and arrows follow the reading direction", () => {
	const { container, rerender } = render(<Chart {...series} />);
	const slider = screen.getByRole("slider");
	expect(slider).toHaveAttribute("tabindex", "0");
	fireEvent.focus(slider);
	fireEvent.pointerEnter(zones(container)[0] ?? document.body);
	expect(fireEvent.keyDown(slider, { key: "ArrowRight" }), "Replaces the native step").toBe(false);
	expect(readout(container)).toHaveTextContent(/^Thu/u);
	fireEvent.pointerEnter(zones(container)[0] ?? document.body);
	fireEvent.change(slider, { target: { value: "4" } });
	expect(readout(container)).toHaveTextContent(/^Fri/u);
	fireEvent.keyDown(slider, { key: "ArrowRight" });
	fireEvent.keyDown(slider, { key: "ArrowLeft" });
	expect(slider, "Stops at the last point").toHaveValue("3");
	expect(fireEvent.keyDown(slider, { altKey: true, key: "ArrowLeft" }), "Leaves shortcuts alone").toBe(true);
	expect(fireEvent.keyDown(slider, { key: "Home" }), "Leaves other keys to the slider").toBe(true);
	expect(slider).toHaveValue("3");
	rerender(<Chart {...series} dir="rtl" />);
	fireEvent.keyDown(slider, { key: "ArrowRight" });
	expect(slider).toHaveValue("2");
	fireEvent.keyDown(slider, { key: "ArrowLeft" });
	expect(slider).toHaveValue("3");
});

test("the slider follows a new peakIndex until the user picks a point", () => {
	const { container, rerender } = render(<Chart {...series} />);
	const slider = screen.getByRole("slider");
	rerender(<Chart {...series} peakIndex={1} />);
	expect(slider).toHaveValue("1");
	fireEvent.pointerDown(zones(container)[3] ?? document.body);
	rerender(<Chart {...series} peakIndex={0} />);
	expect(slider).toHaveValue("3");
	rerender(<Chart {...series} data={series.data.slice(0, 2)} peakIndex={0} />);
	expect(slider).toHaveValue("1");
});

test("hides the readout when new data drops the point under the pointer", () => {
	const { container, rerender } = render(<Chart {...series} />);
	fireEvent.pointerEnter(zones(container)[4] ?? document.body);
	expect(readout(container)).toHaveTextContent(/^Fri/u);
	rerender(<Chart {...series} data={series.data.slice(0, 2)} />);
	expect(readout(container)).toBeNull();
});

test("a press outside the plot leaves the slider, and a press on it keeps the slider", () => {
	const { container } = render(
		<>
			<Chart {...series} />
			<p>Notes</p>
		</>,
	);
	const slider = screen.getByRole("slider");
	act(() => {
		slider.focus();
	});
	expect(readout(container)).toHaveTextContent(/^Wed/u);
	fireEvent.pointerDown(zones(container)[1] ?? document.body);
	expect(slider).toHaveFocus();
	fireEvent.pointerDown(screen.getByText("Notes"));
	expect(slider).not.toHaveFocus();
	expect(readout(container)).toBeNull();
});

test.each([
	[0, "start", "true"],
	[1, null, "false"],
	[2, null, "true"],
	[4, null, "false"],
	[5, "end", "true"],
] as const)("keeps the readout of sample %i in bounds", (index, alignment, below) => {
	const data = [200, 176, 178, 80, 120, 190].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} peakIndex={index} />);
	fireEvent.focus(screen.getByRole("slider"));
	expect(guide(container)).toHaveAttribute("data-below", below);
	expect(guide(container)?.firstElementChild).toHaveClass("baui-tooltip");
	expect(guide(container)?.firstElementChild?.getAttribute("data-align")).toBe(alignment);
});

test.each([
	[-3, "0", "Mon 40 W, Previous week 20 W"],
	[9, "4", "Fri 40 W, Previous week 0 W"],
])("clamps a start of %i to the data", (peakIndex, value, text) => {
	render(<Chart {...series} peakIndex={peakIndex} />);
	expect(screen.getByRole("slider")).toHaveValue(value);
	expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", text);
});

test("centers a lone sample and starts on the first point by default", () => {
	const { container } = render(<Chart {...labels} data={[{ label: "Fri", value: 50 }]} />);
	expect(container.querySelector(".baui-chart-scrub")).toHaveStyle({ gridTemplateColumns: "1fr" });
	fireEvent.focus(screen.getByRole("slider"));
	expect(guide(container)).toHaveStyle({ insetInlineStart: "50%", insetBlockStart: "75%" });
	expect(dots(container)).toEqual([["50%", "75%"]]);
	expect(rows(container)).toEqual(["Fri", "50"]);
	expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "Fri 50");
});

test("lists the values beside the guide, on the side with more room", () => {
	const { container } = render(<Chart {...series} />);
	const list = (index: number) => {
		fireEvent.pointerEnter(zones(container)[index] ?? document.body);
		const element = container.querySelector<HTMLElement>(".baui-chart-list");
		return [element?.dataset["flipped"], element?.style.getPropertyValue("--baui-chart-lead")];
	};
	expect([0, 1, 2, 3, 4].map(list)).toEqual([
		["false", "0"],
		["false", "0.25"],
		["false", "0.5"],
		["true", "0.25"],
		["true", "0"],
	]);
});

test("a missing value is named, without a dot", () => {
	const data = [
		{ label: "Mon", value: null, comparison: 50 },
		{ label: "Tue", value: 100, comparison: null },
	];
	const chart = <Chart {...series} data={data} missingLabel="No data" peakIndex={0} />;
	const { container, rerender } = render(chart);
	const slider = screen.getByRole("slider");
	fireEvent.focus(slider);
	expect(dots(container)).toEqual([["0%", "75%"]]);
	expect(container.querySelector(".baui-chart-dot")).toHaveClass("baui-chart-comparison");
	expect(rows(container)).toEqual(["Mon", "Power", "No data", "Previous week", "50 W"]);
	expect(slider).toHaveAttribute("aria-valuetext", "Mon No data, Previous week 50 W");
	fireEvent.change(slider, { target: { value: "1" } });
	expect(dots(container)).toEqual([["100%", "50%"]]);
	expect(container.querySelector(".baui-chart-dot")).not.toHaveClass("baui-chart-comparison");
	rerender(<Chart {...labels} data={[{ label: "Mon", value: null }]} min={-200} />);
	expect(dots(container)).toEqual([]);
	expect(guide(container), "The label stands on the zero line").toHaveStyle({ insetBlockStart: "50%" });
	expect(rows(container)).toEqual(["Mon", "–"]);
});

test("a value beyond the scale is marked at the edge and read out in full", () => {
	const data = [500, -500].map((value) => ({ label: String(value), value }));
	const { container } = render(<Chart {...labels} data={data} />);
	fireEvent.focus(screen.getByRole("slider"));
	expect(dots(container)).toEqual([["0%", "0%"]]);
	expect(guide(container)).toHaveAttribute("data-below", "true");
	expect(rows(container)).toEqual(["500", "500"]);
	fireEvent.change(screen.getByRole("slider"), { target: { value: "1" } });
	expect(dots(container)).toEqual([["100%", "100%"]]);
});

test("bars have no readout", () => {
	render(<Chart {...series} variant="bar" />);
	expect(screen.queryByRole("slider")).toBeNull();
});
