import { screen } from "@testing-library/react";

/** The accessible names of the two knobs in the tests of RangeSlider. */
export const labels = ["Lowest price", "Highest price"] as const;

export const low = () => screen.getByRole<HTMLInputElement>("slider", { name: "Lowest price" });

export const high = () => screen.getByRole<HTMLInputElement>("slider", { name: "Highest price" });

/** Both values as people read them. */
export const text = () => document.querySelector(".baui-slider-value")?.textContent;

export const track = () => {
	const element = document.querySelector<HTMLElement>(".baui-slider-track");
	if (!element) {
		throw new Error("No track");
	}
	return element;
};
