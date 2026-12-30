import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { expect, it, vi } from "vitest";

import RangeSlider from "@/components/inputs/RangeSlider";

import { high, labels, low, text, track } from "./slider";

// jsdom has no layout: the input is 440px wide and 40px high, so its knob travels 400px and 4px are one step.
const point = (
	type: string,
	clientX: number,
	{ target = track(), ...rest }: { button?: number; isPrimary?: boolean; target?: Element } = {},
) =>
	fireEvent(
		target,
		new PointerEvent(type, { bubbles: true, clientX: 20 + clientX, isPrimary: true, pointerId: 1, ...rest }),
	);
const click = (clientX: number) =>
	fireEvent(track(), new MouseEvent("click", { bubbles: true, clientX: 20 + clientX }));

const draggable = (props: Partial<ComponentProps<typeof RangeSlider>> = {}) => {
	const onValueChange = vi.fn();
	render(
		<RangeSlider
			aria-label="Price"
			defaultValue={[40, 60]}
			distribution={[1, 2]}
			labels={labels}
			onValueChange={onValueChange}
			{...props}
		/>,
	);
	vi.spyOn(low(), "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 440, 40));
	low().style.blockSize = "40px";
	const slider = screen.getByRole("group", { name: "Price" });
	const capture = vi.fn();
	slider.setPointerCapture = capture;
	return { capture, onValueChange, slider };
};

it("drags the filled part with both knobs and stops at the ends of the scale", () => {
	const { capture, onValueChange } = draggable();
	point("pointermove", 200);
	point("pointerdown", 200);
	point("pointermove", 203);
	expect(onValueChange, "A hand that shakes drags nothing").not.toHaveBeenCalled();
	expect(capture).not.toHaveBeenCalled();
	point("pointermove", 240);
	expect(low(), "The arrow keys go on from here").toHaveFocus();
	expect(text()).toBe("50 – 70");
	point("pointermove", 241);
	expect(onValueChange).toHaveBeenCalledOnce();
	point("pointermove", 201);
	expect(text(), "Back where it began").toBe("40 – 60");
	point("pointermove", 900);
	expect(text()).toBe("80 – 100");
	point("pointermove", -900);
	expect(text()).toBe("0 – 20");
	expect(capture).toHaveBeenCalledExactlyOnceWith(1);
	point("pointerup", -900);
	click(280);
	expect(text(), "The click that ends a drag moves nothing").toBe("0 – 20");
	point("pointermove", 200);
	expect(text(), "It ended").toBe("0 – 20");
	point("pointerdown", 300);
	point("pointerup", 300);
	click(300);
	expect(text(), "The next press counts again").toBe("0 – 75");
	fireEvent.change(low(), { target: { value: 50 } });
	expect(text(), "And a knob moves alone").toBe("50 – 75");
});

it("ends a press that leaves before it drags, and keeps a drag that leaves", () => {
	const { onValueChange, slider } = draggable();
	point("pointerdown", 200);
	fireEvent.pointerLeave(slider, { isPrimary: true });
	point("pointermove", 280);
	expect(onValueChange, "It may have been let go outside").not.toHaveBeenCalled();
	point("pointerdown", 200);
	point("pointermove", 240);
	fireEvent.pointerLeave(slider, { isPrimary: true });
	point("pointermove", 280);
	expect(text()).toBe("60 – 80");
});

it("follows the first finger only", () => {
	draggable();
	point("pointerdown", 200, { isPrimary: false });
	point("pointermove", 240);
	expect(text()).toBe("40 – 60");
	point("pointerdown", 200);
	for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
		point(type, 300, { isPrimary: false });
	}
	point("pointermove", 240);
	expect(text()).toBe("50 – 70");
});

it("moves the nearer knob while the whole scale is chosen, also when the hand shakes", () => {
	draggable({ defaultValue: [0, 99.5], step: 3 });
	expect(text()).toBe("0 – 99");
	point("pointerdown", 100);
	point("pointermove", 108);
	point("pointerup", 108);
	click(108);
	expect(text()).toBe("27 – 99");
	fireEvent.change(low(), { target: { value: 0 } });
	fireEvent.change(high(), { target: { value: 60 } });
	point("pointerdown", 100);
	point("pointermove", 112);
	expect(text(), "There is room above").toBe("3 – 63");
});

it("marks no text during a drag and leaves a press on a knob to the browser", () => {
	const onMouseDown = vi.fn();
	draggable({ onMouseDown });
	expect(fireEvent.mouseDown(track())).toBe(false);
	expect(fireEvent.mouseDown(low())).toBe(true);
	expect(onMouseDown).toHaveBeenCalledTimes(2);
});

it("reports a drag to the form like any native change", () => {
	const onChange = vi.fn();
	const { slider } = draggable({ onChange });
	const native = vi.fn();
	for (const type of ["input", "change"]) {
		slider.addEventListener(type, native);
	}
	point("pointerdown", 200);
	point("pointermove", 240);
	expect(onChange).toHaveBeenCalledOnce();
	expect(native).toHaveBeenCalledTimes(2);
});

it("drags on the bars too, but not beside the filled part, on a knob or with another button", () => {
	draggable();
	const bar = document.querySelector(".baui-slider-bars > span") ?? track();
	point("pointerdown", 200, { target: bar });
	point("pointermove", 240, { target: bar });
	point("pointerup", 240, { target: bar });
	expect(text()).toBe("50 – 70");
	for (const [clientX, options] of [
		[200, {}],
		[280, {}],
		[240, { target: low() }],
		[240, { button: 2 }],
	] as const) {
		point("pointerdown", clientX, options);
		point("pointermove", 340);
		expect(text()).toBe("50 – 70");
	}
});

it("puts back what was there when a press turns into scrolling the page", () => {
	const { onValueChange } = draggable();
	point("pointerdown", 200);
	point("pointercancel", 200);
	expect(onValueChange).not.toHaveBeenCalled();
	point("pointerdown", 160, { target: low() });
	fireEvent.change(low(), { target: { value: 30 } });
	point("pointercancel", 160, { target: low() });
	expect(text()).toBe("40 – 60");
	point("pointerdown", 240, { target: high() });
	fireEvent.change(high(), { target: { value: 70 } });
	point("pointercancel", 240, { target: high() });
	expect(text()).toBe("40 – 60");
	point("pointerdown", 200);
	point("pointermove", 240);
	point("pointercancel", 240);
	point("pointermove", 280);
	expect(text()).toBe("40 – 60");
});

it("stays still while disabled and hands every event to the caller", () => {
	const spies = {
		onClick: vi.fn(),
		onPointerCancel: vi.fn(),
		onPointerDown: vi.fn(),
		onPointerLeave: vi.fn(),
		onPointerMove: vi.fn(),
		onPointerUp: vi.fn(),
	};
	const { slider } = draggable({ ...spies, disabled: true });
	for (const type of ["pointerdown", "pointermove", "pointerup", "pointercancel"]) {
		point(type, type === "pointermove" ? 240 : 200);
	}
	fireEvent.pointerLeave(slider);
	fireEvent.click(track());
	expect(text()).toBe("40 – 60");
	for (const spy of Object.values(spies)) {
		expect(spy).toHaveBeenCalledOnce();
	}
});

it("keeps the length of a part whichever knob moves", () => {
	render(<RangeSlider aria-label="Part" defaultValue={[10, 15.5]} labels={labels} max={30} step={0.5} keepLength />);
	fireEvent.change(low(), { target: { value: 12.5 } });
	expect(text()).toBe("12.5 – 18");
	fireEvent.change(high(), { target: { value: 30 } });
	expect(text()).toBe("24.5 – 30");
	fireEvent.change(high(), { target: { value: 1 } });
	expect(text()).toBe("0 – 5.5");
	point("pointerdown", 0, { target: high() });
	fireEvent.change(high(), { target: { value: 20 } });
	expect(text()).toBe("14.5 – 20");
	point("pointercancel", 0, { target: high() });
	expect(text(), "Both come back").toBe("0 – 5.5");
});
