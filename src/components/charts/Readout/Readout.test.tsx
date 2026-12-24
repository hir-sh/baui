import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { dots, guide, labels, rows, series, zones } from "@tests/chartData";
import { expect, test, vi } from "vitest";

import Chart from "@/components/charts/Chart";

import Readout from "./Readout";

const readout = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-readout");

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
	expect(guide(container)).toHaveStyle({ insetInlineStart: "25%", insetBlockStart: "50%" });
	expect(dots(container)).toEqual([
		["25%", "50%"],
		["25%", "75%"],
	]);
	expect(rows(container)).toEqual(["Tue", "100 W", "50 W"]);
	fireEvent.pointerEnter(wednesday ?? document.body);
	expect(rows(container)).toEqual(["Wed", "160 W", "140 W"]);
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

test("bars have the same slider and readout", () => {
	const { container } = render(<Chart {...series} variant="bar" />);
	const slider = screen.getByRole("slider", { name: series.valueLabel });
	expect(slider).toHaveAttribute("aria-valuetext", "Wed 160 W, Previous week 140 W");
	expect(container.querySelector(".baui-chart-scrub")).toHaveStyle({ gridTemplateColumns: "1fr 1fr 1fr 1fr 1fr" });
	fireEvent.pointerEnter(zones(container)[1] ?? document.body);
	expect(readout(container)).toHaveAttribute("data-bars", "true");
	expect(rows(container)).toEqual(["Tue", "100 W", "50 W"]);
});

test("a click or Enter hands over the picked point, and moving does not", async () => {
	const user = userEvent.setup();
	const onPointSelect = vi.fn<(index: number) => void>();
	const onSubmit = vi.fn<() => void>();
	const chart = (select?: typeof onPointSelect) => (
		<form onSubmit={onSubmit}>
			<Chart {...series} onPointSelect={select} />
		</form>
	);
	const { container, rerender } = render(chart(onPointSelect));
	const scrub = container.querySelector(".baui-chart-scrub");
	expect(scrub).toHaveAttribute("data-selectable", "true");
	await user.click(zones(container)[3] ?? document.body);
	expect(onPointSelect.mock.calls).toEqual([[3]]);
	const slider = screen.getByRole("slider");
	expect(slider).toHaveFocus();
	await user.keyboard("{ArrowRight}");
	expect(onPointSelect).toHaveBeenCalledTimes(1);
	expect(fireEvent.keyDown(slider, { key: "Enter" }), "Keeps the form from submitting").toBe(false);
	expect(onPointSelect).toHaveBeenLastCalledWith(4);
	expect(fireEvent.keyDown(slider, { ctrlKey: true, key: "Enter" })).toBe(true);
	expect(onPointSelect).toHaveBeenCalledTimes(2);
	rerender(chart());
	expect(scrub).toHaveAttribute("data-selectable", "false");
	await user.click(zones(container)[0] ?? document.body);
	expect(fireEvent.keyDown(slider, { key: "Enter" }), "Leaves Enter to the form").toBe(true);
	expect(onPointSelect).toHaveBeenCalledTimes(2);
	expect(onSubmit).not.toHaveBeenCalled();
});

const names = ["One", "Two", "Three"];

const draw = (onPointSelect?: (index: number) => void) =>
	render(
		<Readout
			areas={names.map((key) => ({ key, "data-level": key.length }))}
			className="cells"
			label="Orders"
			start={1}
			stepsOf={() => ({ ArrowDown: 2, ArrowUp: -1 })}
			textOf={(index) => names[index]}
			onPointSelect={onPointSelect}
		>
			{(index) => <output>{names[index]}</output>}
		</Readout>,
	);

test("draws an area per point and the caller's readout for the one under the pointer", () => {
	const { container } = draw();
	const scrub = container.querySelector(".baui-chart-scrub");
	expect(scrub).toHaveClass("cells");
	expect(scrub).toHaveAttribute("data-selectable", "false");
	const areas = Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-scrub > span"));
	expect(areas.map(({ dataset }) => dataset["level"])).toEqual(["3", "3", "5"]);
	expect(screen.queryByRole("status")).toBeNull();
	fireEvent.pointerEnter(areas[2] ?? document.body);
	expect(screen.getByRole("status")).toHaveTextContent("Three");
});

test("moves by the caller's steps and stays put where a step leads out", () => {
	draw();
	const slider = screen.getByRole("slider", { name: "Orders" });
	expect(slider).toHaveAttribute("aria-valuetext", "Two");
	fireEvent.keyDown(slider, { key: "ArrowDown" });
	expect(slider).toHaveValue("1");
	fireEvent.keyDown(slider, { key: "ArrowUp" });
	expect(slider).toHaveValue("0");
	fireEvent.keyDown(slider, { key: "ArrowUp" });
	expect(slider).toHaveValue("0");
	fireEvent.keyDown(slider, { key: "ArrowDown" });
	expect(slider).toHaveValue("2");
});

test("hands over the picked point with Enter or a click, but not with a shortcut", () => {
	const onPointSelect = vi.fn();
	draw(onPointSelect);
	const slider = screen.getByRole("slider");
	expect(fireEvent.keyDown(slider, { key: "Enter" }), "Does not submit a form").toBe(false);
	fireEvent.keyDown(slider, { ctrlKey: true, key: "Enter" });
	fireEvent.click(slider);
	expect(onPointSelect.mock.calls).toEqual([[1], [1]]);
});
