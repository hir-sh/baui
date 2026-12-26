import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { createRef } from "react";
import { expect, it, vi } from "vitest";

import RangeSlider from "./RangeSlider";

const labels = ["Lowest price", "Highest price"] as const;
const low = () => screen.getByRole<HTMLInputElement>("slider", { name: "Lowest price" });
const high = () => screen.getByRole<HTMLInputElement>("slider", { name: "Highest price" });
const text = () => document.querySelector(".baui-slider-value")?.textContent;
const track = () => {
	const element = document.querySelector<HTMLElement>(".baui-slider-track");
	if (!element) {
		throw new Error("No track");
	}
	return element;
};

it("is a group of two native range inputs over the whole scale", () => {
	const ref = createRef<HTMLFieldSetElement>();
	render(
		<form aria-label="Filter">
			<RangeSlider ref={ref} aria-label="Price" className="wide" labels={labels} names={["from", "to"]} />
		</form>,
	);
	expect(screen.getByRole("group", { name: "Price" })).toBe(ref.current);
	expect(ref.current).toHaveClass("baui-slider", "baui-range-slider", "wide");
	expect(screen.getByRole("form")).toHaveFormValues({ from: "0", to: "100" });
	expect(low()).toHaveAttribute("step", "1");
	expect(text()).toBe("0 – 100");
	expect(track()).not.toHaveAttribute("data-low-on-top");
	expect(document.querySelector(".baui-slider-bars")).toBeNull();
});

it("has no role of its own inside a named group", () => {
	render(<RangeSlider labels={labels} />);
	expect(document.querySelector("fieldset")).toHaveAttribute("role", "none");
});

it("writes both values and hands them out in order", () => {
	const onValueChange = vi.fn();
	render(
		<RangeSlider
			aria-label="Price"
			defaultValue={[800, 1600]}
			formatRange={(from, to) => `${from} to ${to}`}
			formatValue={(value) => `€${String(value)}`}
			labels={labels}
			max={3000}
			step={50}
			onValueChange={onValueChange}
		/>,
	);
	expect(text()).toBe("€800 to €1600");
	expect(low()).toHaveAttribute("aria-valuetext", "€800");
	expect(high()).toHaveAttribute("aria-valuetext", "€1600");
	fireEvent.change(low(), { target: { value: 1000 } });
	expect(onValueChange).toHaveBeenLastCalledWith([1000, 1600]);
	fireEvent.change(high(), { target: { value: 2000 } });
	expect(onValueChange).toHaveBeenLastCalledWith([1000, 2000]);
	expect(text()).toBe("€1000 to €2000");
});

it("never lets the two pass each other", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[40, 60]} labels={labels} />);
	fireEvent.change(low(), { target: { value: 90 } });
	expect(text()).toBe("60 – 60");
	expect(track()).toHaveAttribute("data-low-on-top", "true");
	fireEvent.change(low(), { target: { value: 50 } });
	expect(track()).not.toHaveAttribute("data-low-on-top");
	fireEvent.change(high(), { target: { value: 10 } });
	expect(text()).toBe("50 – 50");
});

it("follows controlled values and returns to the first ones with the form", async () => {
	const { rerender } = render(<RangeSlider aria-label="Price" labels={labels} value={[10, 20]} />);
	fireEvent.change(low(), { target: { value: 15 } });
	expect(low()).toHaveValue("10");
	rerender(<RangeSlider aria-label="Price" labels={labels} value={[30, 40]} hideValue />);
	expect(low()).toHaveValue("30");
	expect(text()).toBeUndefined();
	rerender(
		<form aria-label="Filter">
			<RangeSlider aria-label="Price" labels={labels} min={20} />
		</form>,
	);
	fireEvent.change(low(), { target: { value: 50 } });
	expect(text()).toBe("50 – 100");
	screen.getByRole<HTMLFormElement>("form").reset();
	await waitFor(() => {
		expect(text()).toBe("20 – 100");
	});
});

it("draws where things are and marks the bars inside the range", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[25, 60]} distribution={[1, 4, 2, 0]} labels={labels} />);
	const bars = [...document.querySelectorAll<HTMLElement>(".baui-slider-bars > span")];
	expect(bars.map(({ style }) => style.blockSize)).toEqual(["25%", "100%", "50%", "0%"]);
	expect(bars.map((bar) => bar.hasAttribute("data-in"))).toEqual([false, true, false, false]);
	expect(bars[0]?.parentElement).toHaveAttribute("aria-hidden", "true");
});

it("draws only empty bars while there is nothing", () => {
	render(
		<RangeSlider aria-label="Price" distribution={[0, 0]} labels={labels} marks={[{ value: 0, label: "€0" }]} />,
	);
	const bars = [...document.querySelectorAll<HTMLElement>(".baui-slider-bars > span")];
	expect(bars.map(({ style }) => style.blockSize)).toEqual(["0%", "0%"]);
	expect(screen.getByText("€0")).toBeInTheDocument();
});

// jsdom has no layout: the input is 440px wide and 40px high, so its knob travels 400px.
const press = (clientX: number, dir = "ltr") => {
	vi.spyOn(low(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 440, 40));
	low().style.blockSize = "40px";
	low().style.direction = dir;
	fireEvent(track(), new MouseEvent("click", { bubbles: true, clientX }));
};

it("moves the nearer knob to a press on the track", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[40, 60]} labels={labels} />);
	press(20 + 0.1 * 400);
	expect(text()).toBe("10 – 60");
	expect(low()).toHaveFocus();
	press(20 + 0.8 * 400);
	expect(text()).toBe("10 – 80");
	expect(high()).toHaveFocus();
	press(20 + 0.2 * 400, "rtl");
	expect(text()).toBe("10 – 80");
	press(20 + 0.7 * 400, "rtl");
	expect(text()).toBe("30 – 80");
});

it("separates two knobs on one spot in the direction of the press", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[50, 50]} labels={labels} />);
	press(20 + 0.6 * 400);
	expect(text()).toBe("50 – 60");
	fireEvent.change(high(), { target: { value: 50 } });
	press(20 + 0.3 * 400);
	expect(text()).toBe("30 – 50");
});

it("leaves a press on a knob to the browser and stays still while disabled", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[40, 60]} labels={labels} disabled />);
	press(60);
	fireEvent(low(), new MouseEvent("click", { bubbles: true, clientX: 60 }));
	expect(text()).toBe("40 – 60");
});

it("leaves a press on a knob alone while people can move it", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[40, 60]} labels={labels} />);
	press(60);
	expect(text()).toBe("10 – 60");
	fireEvent(low(), new MouseEvent("click", { bubbles: true, clientX: 20 + 0.9 * 400 }));
	expect(text()).toBe("10 – 60");
	expect(low()).toHaveFocus();
});

it("reads a press on a scale and a track that start anywhere", () => {
	render(<RangeSlider aria-label="Price" defaultValue={[200, 300]} labels={labels} max={300} min={100} />);
	vi.spyOn(low(), "getBoundingClientRect").mockReturnValue(new DOMRect(50, 0, 440, 40));
	low().style.blockSize = "40px";
	fireEvent(track(), new MouseEvent("click", { bubbles: true, clientX: 50 + 20 + 100 }));
	expect(text()).toBe("150 – 300");
	fireEvent(track(), new MouseEvent("click", { bubbles: true, clientX: 50 + 20 + 160 }));
	expect(text()).toBe("180 – 300");
});

it("takes its name from another element and fills bars up to both ends", () => {
	render(
		<>
			<h2 id="price">Price</h2>
			<RangeSlider aria-labelledby="price" defaultValue={[25, 75]} distribution={[1, 1]} labels={labels} />
		</>,
	);
	expect(screen.getByRole("group", { name: "Price" })).not.toHaveAttribute("role");
	expect(document.querySelectorAll("[data-in]")).toHaveLength(2);
});

it("shows and sends the same values when they lie between two steps", () => {
	render(
		<form aria-label="Filter">
			<RangeSlider aria-label="Price" labels={labels} max={1000} min={50} names={["from", "to"]} step={100} />
		</form>,
	);
	expect(text()).toBe("50 – 950");
	expect(high()).toHaveAttribute("aria-valuetext", "950");
	expect(screen.getByRole("form")).toHaveFormValues({ from: "50", to: "950" });
});
