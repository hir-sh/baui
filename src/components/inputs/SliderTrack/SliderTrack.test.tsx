import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";

import SliderTrack from "./SliderTrack";

const knobs = [{ id: 0, input: <input aria-label="Goal" type="range" />, share: 0.5 }] as const;
const props = { filled: [0.25, 0.5], knobs, max: 100, min: 0, text: "€50" } as const;
const variable = (element: Element | null | undefined, name: string) =>
	element instanceof HTMLElement ? element.style.getPropertyValue(`--baui-slider-${name}`) : undefined;

it("draws the value, the filled part and the knob for the eyes only", () => {
	render(<SliderTrack {...props} data-testid="track" />);
	expect(screen.getByText("€50")).toHaveAttribute("aria-hidden", "true");
	const track = screen.getByTestId("track");
	expect(track).toHaveClass("baui-slider-track");
	expect([variable(track, "from"), variable(track, "to")]).toEqual(["0.25", "0.5"]);
	const knob = screen.getByRole("slider", { name: "Goal" }).nextElementSibling;
	expect(knob).toHaveClass("baui-slider-knob");
	expect(knob).toHaveAttribute("aria-hidden", "true");
	expect(variable(knob, "at")).toBe("0.5");
	expect(document.querySelector(".baui-slider-marks")).toBeNull();
});

it("can leave out the value, stand below a picture and name points on the way", () => {
	render(
		<SliderTrack
			{...props}
			marks={[
				{ value: 20, label: "Low" },
				{ value: 60, label: "Half" },
			]}
			min={20}
			scene={<b>Bars</b>}
			hideValue
		/>,
	);
	expect(screen.queryByText("€50")).toBeNull();
	expect(screen.getByText("Bars").nextElementSibling).toHaveClass("baui-slider-track");
	expect(screen.getByText("Half").parentElement).toHaveAttribute("aria-hidden", "true");
	expect(variable(screen.getByText("Low"), "at")).toBe("0");
	expect(variable(screen.getByText("Half"), "at")).toBe("0.5");
});
