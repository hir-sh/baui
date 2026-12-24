import { fireEvent, render, screen, within } from "@testing-library/react";
import { createRef } from "react";
import { expect, test } from "vitest";

import Heatmap from "./Heatmap";

const labels = {
	caption: "Orders by weekday and hour",
	columnLabel: "Hour",
	detailsLabel: "View amounts",
	summary: "Most orders come in on Tuesday at 10.",
	valueLabel: "Orders",
};
const week = {
	...labels,
	columns: ["9:00", "10:00", "11:00"],
	data: [
		{ label: "Monday", tickLabel: "Mon", values: [0, 3, 6] },
		{ label: "Tuesday", values: [1, 10, null] },
	],
};
const cells = (container: HTMLElement) =>
	Array.from(container.querySelectorAll<HTMLElement>(".baui-chart-scrub > span"));
const texts = (container: HTMLElement, selector: string) =>
	Array.from(container.querySelectorAll(selector), ({ textContent }) => textContent);
const readout = (container: HTMLElement) => container.querySelector<HTMLElement>(".baui-chart-readout");

test("draws every amount in one of five steps, apart from zero and missing ones", () => {
	const ref = createRef<HTMLElement>();
	const { container } = render(<Heatmap {...week} ref={ref} className="hours" id="orders" />);
	const figure = screen.getByRole("figure", { name: week.summary });
	expect(figure).toBe(ref.current);
	expect(figure).toHaveClass("baui-chart", "baui-heatmap", "hours");
	expect(figure).toHaveAttribute("id", "orders");
	expect(cells(container).map(({ dataset }) => dataset["level"])).toEqual(["0", "2", "3", "1", "5", undefined]);
	expect(texts(container, ".baui-heatmap-rows > span")).toEqual(["Mon", "Tuesday"]);
	expect(texts(container, ".baui-heatmap-columns > span")).toEqual(["9:00", "10:00", "11:00"]);
	expect(texts(container, ".baui-heatmap-scale > span")).toEqual(["Orders", "010"]);
	expect(container.querySelectorAll(".baui-heatmap-scale [data-level]")).toHaveLength(6);
});

test("lists every amount in a table with a row per hour", () => {
	render(<Heatmap {...week} formatValue={(value) => `${String(value)} orders`} missingLabel="Closed" />);
	const table = within(screen.getByRole("table", { hidden: true, name: week.caption }));
	const rows = table.getAllByRole("row", { hidden: true });
	expect(rows.map(({ children }) => Array.from(children, ({ textContent }) => textContent))).toEqual([
		["Hour", "Monday", "Tuesday"],
		["9:00", "0 orders", "1 orders"],
		["10:00", "3 orders", "10 orders"],
		["11:00", "6 orders", "Closed"],
	]);
});

test("reads out the cell under the pointer, and the slider starts on the largest amount", () => {
	const { container } = render(<Heatmap {...week} />);
	const slider = screen.getByRole("slider", { name: "Orders" });
	expect(slider).toHaveAttribute("aria-valuetext", "Tuesday 10:00 10");
	expect(readout(container)).toBeNull();
	fireEvent.pointerEnter(cells(container)[5] ?? document.body);
	expect(readout(container)).toHaveAttribute("aria-hidden", "true");
	expect(readout(container)).toHaveStyle({ "--baui-heatmap-column": "2", "--baui-heatmap-row": "1" });
	expect(texts(container, ".baui-chart-pair > span")).toEqual(["Tuesday 11:00", "–"]);
	fireEvent.pointerLeave(container.querySelector(".baui-chart-scrub") ?? document.body);
	expect(readout(container)).toBeNull();
});

const press = (keys: readonly string[]) => {
	const slider = screen.getByRole("slider");
	return keys.map((key) => {
		fireEvent.keyDown(slider, { key });
		return slider.getAttribute("aria-valuetext");
	});
};

test("arrow keys follow the drawing and stop at its edges", () => {
	render(<Heatmap {...week} />);
	expect(press(["ArrowUp", "ArrowUp", "ArrowRight", "ArrowRight", "ArrowDown", "ArrowRight", "ArrowDown"])).toEqual([
		"Monday 10:00 3",
		"Monday 10:00 3",
		"Monday 11:00 6",
		"Monday 11:00 6",
		"Tuesday 11:00 –",
		"Tuesday 11:00 –",
		"Tuesday 11:00 –",
	]);
	expect(press(["ArrowLeft", "ArrowLeft", "ArrowLeft"])).toEqual([
		"Tuesday 10:00 10",
		"Tuesday 9:00 1",
		"Tuesday 9:00 1",
	]);
});

test("arrow keys follow a turned plot, also from right to left", () => {
	const turned = <style>{"input { --baui-heatmap-turned: 1 }"}</style>;
	const { rerender } = render(
		<div dir="ltr">
			{turned}
			<Heatmap {...week} />
		</div>,
	);
	expect(press(["ArrowLeft", "ArrowDown", "ArrowDown", "ArrowRight", "ArrowUp", "ArrowUp", "ArrowUp"])).toEqual([
		"Monday 10:00 3",
		"Monday 11:00 6",
		"Monday 11:00 6",
		"Tuesday 11:00 –",
		"Tuesday 10:00 10",
		"Tuesday 9:00 1",
		"Tuesday 9:00 1",
	]);
	rerender(
		<div dir="rtl">
			{turned}
			<Heatmap {...week} />
		</div>,
	);
	expect(press(["ArrowRight", "ArrowLeft"])).toEqual(["Monday 9:00 0", "Tuesday 9:00 1"]);
});

test("arrow keys stop at the end of a row that runs from the right", () => {
	render(
		<div dir="rtl">
			<Heatmap {...week} />
		</div>,
	);
	expect(press(["ArrowRight", "ArrowRight", "ArrowLeft"])).toEqual([
		"Tuesday 9:00 1",
		"Tuesday 9:00 1",
		"Tuesday 10:00 10",
	]);
});

test("names at most six columns, evenly spaced", () => {
	const columns = Array.from({ length: 24 }, (_, hour) => `${String(hour)}:00`);
	const data = [{ label: "Monday", values: columns.map((_, hour) => hour) }];
	const { container, rerender } = render(<Heatmap {...labels} columns={columns} data={data} />);
	expect(texts(container, ".baui-heatmap-columns > span")).toEqual([
		"0:00",
		"4:00",
		"8:00",
		"12:00",
		"16:00",
		"20:00",
	]);
	expect(container.querySelector("[data-last]")).toBeNull();
	rerender(<Heatmap {...labels} columns={columns.slice(0, 13)} data={data} />);
	expect(texts(container, "[data-last]"), "Only where the last column has a name").toEqual(["12:00"]);
	rerender(<Heatmap {...labels} columns={columns.slice(0, 6)} data={data} />);
	expect(container.querySelector("[data-last]"), "Six columns are wide enough").toBeNull();
});

test("a week without any amount stays blank, and no data shows the summary", () => {
	const { container, rerender } = render(
		<Heatmap {...week} data={[{ label: "Monday", values: [-2, 0] }]} summary="No orders yet" />,
	);
	expect(cells(container).map(({ dataset }) => dataset["level"])).toEqual(["0", "0", undefined]);
	expect(screen.getByRole("slider")).toHaveValue("1");
	rerender(<Heatmap {...week} data={[]} summary="No orders yet" />);
	expect(screen.getByText("No orders yet")).toHaveClass("baui-heatmap");
	expect(screen.queryByRole("slider")).toBeNull();
});
