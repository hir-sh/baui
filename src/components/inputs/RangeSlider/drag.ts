import { type ComponentProps, type MouseEvent, type PointerEvent, useRef } from "react";

import { enter } from "@/hooks/useField";
import { chain } from "@/shared/events";
import { onStep } from "@/shared/reading";

export type SliderRange = readonly [low: number, high: number];

interface Scale {
	max: number;
	min: number;
	step: number;
}

/** Moves both values by the same distance, as far as the scale allows. */
export const shift = ([low, high]: SliderRange, by: number, scale: Scale): SliderRange => {
	const last = onStep({ ...scale, value: scale.max });
	const way = Math.min(Math.max(Math.round(by / scale.step) * scale.step, scale.min - low), last - high);
	return [onStep({ ...scale, value: low + way }), onStep({ ...scale, value: high + way })];
};

/** Where a pointer is on the way of the knobs, from 0 at the start to 1 at the end. */
export const shareAt = (input: HTMLInputElement, clientX: number) => {
	const { left, right, width } = input.getBoundingClientRect();
	const { blockSize, direction } = getComputedStyle(input);
	// The native knob is as wide as the input is high, and its middle stops half a knob before the ends.
	const size = parseFloat(blockSize);
	const along = direction === "rtl" ? right - clientX : clientX - left;
	return (along - size / 2) / (width - size);
};

/** The first of the two inputs while people may move it, for a pointer beside the knobs or on the bars above them. */
export const inputBeside = (slider: HTMLElement, target: EventTarget) =>
	target instanceof Element && target.matches(".baui-slider-track, .baui-slider-bars, .baui-slider-bars > *")
		? slider.querySelector<HTMLInputElement>("input:enabled")
		: null;

interface Drag {
	/** The input that tells where the pointer is. Null while nothing is dragged. */
	input: HTMLInputElement | null;
	moved: boolean;
	range: SliderRange;
	share: number;
	x: number;
}

type Handlers = Pick<
	ComponentProps<"fieldset">,
	"onClick" | "onMouseDown" | "onPointerCancel" | "onPointerDown" | "onPointerLeave" | "onPointerMove" | "onPointerUp"
>;
type Move = PointerEvent<HTMLFieldSetElement>;
type Press = MouseEvent<HTMLFieldSetElement>;

// Less is the hand that shakes during a press.
const threshold = 4;

const put = (input: HTMLInputElement, value: number) => {
	enter(input, (changed) => {
		changed.valueAsNumber = value;
	});
};

/** What a press starts. Without an input there is nothing to drag. */
const pressed = ({ button, clientX, currentTarget, target }: Move, range: SliderRange, scale: Scale): Drag => {
	// The whole scale has nowhere to go, so there a press moves the nearer knob, also when the hand shakes.
	const free = range[0] > scale.min || range[1] < onStep({ ...scale, value: scale.max });
	const input = button === 0 && free ? inputBeside(currentTarget, target) : null;
	const share = input ? shareAt(input, clientX) : 0;
	const value = scale.min + share * (scale.max - scale.min);
	const inside = value > range[0] && value < range[1];
	return { input: inside ? input : null, moved: false, range, share, x: clientX };
};

// A press that turns into scrolling the page never meant a value, so what was there comes back, also for one knob.
const restore = (slider: HTMLElement, range: SliderRange) => {
	const inputs = [...slider.querySelectorAll("input")];
	const changed = inputs.findIndex((input, index) => input.valueAsNumber !== range[index]);
	const [input, value] = [inputs[changed], range[changed]];
	if (input && value !== undefined) {
		put(input, value);
	}
};

// A drag beside the knobs marks no text on its way. Without selection in CSS, Safari would no longer move a knob.
const still = (event: Press) => {
	if (inputBeside(event.currentTarget, event.target)) {
		event.preventDefault();
	}
};

// A second finger neither starts nor steers a drag.
const first = (event: Move, handle: (event: Move) => void) => {
	if (event.isPrimary) {
		handle(event);
	}
};

/**
 * Drags the filled part with both knobs. Only the lower one reports the way, like after any native change, and the
 * slider carries the other along while `keeps` says so. A click that ends no drag is a `tap`.
 */
export const useDrag = (range: SliderRange, scale: Scale, tap: (event: Press) => void, theirs: Handlers) => {
	const dragRef = useRef<Drag>({ input: null, moved: false, range, share: 0, x: 0 });
	const release = () => {
		dragRef.current.input = null;
	};
	const move = ({ clientX, currentTarget, pointerId }: Move) => {
		const { input, moved, range: start, share, x } = dragRef.current;
		if (!input || (!moved && Math.abs(clientX - x) < threshold)) {
			return;
		}
		if (!moved) {
			dragRef.current.moved = true;
			currentTarget.setPointerCapture(pointerId);
			input.focus();
		}
		put(input, shift(start, (shareAt(input, clientX) - share) * (scale.max - scale.min), scale)[0]);
	};
	const handlers = {
		onClick: (event: Press) => {
			if (!dragRef.current.moved) {
				tap(event);
			}
			theirs.onClick?.(event);
		},
		onMouseDown: chain(still, theirs.onMouseDown),
		onPointerCancel: (event: Move) => {
			first(event, ({ currentTarget }) => {
				restore(currentTarget, dragRef.current.range);
				release();
			});
			theirs.onPointerCancel?.(event);
		},
		onPointerDown: (event: Move) => {
			first(event, () => {
				dragRef.current = pressed(event, range, scale);
			});
			theirs.onPointerDown?.(event);
		},
		onPointerLeave: (event: Move) => {
			// Before the drag begins, a mouse can leave and be let go elsewhere without a word.
			if (event.isPrimary && !dragRef.current.moved) {
				release();
			}
			theirs.onPointerLeave?.(event);
		},
		onPointerMove: (event: Move) => {
			first(event, move);
			theirs.onPointerMove?.(event);
		},
		onPointerUp: (event: Move) => {
			first(event, release);
			theirs.onPointerUp?.(event);
		},
	};
	/** Whether both knobs move now. */
	const keeps = () => dragRef.current.moved && dragRef.current.input !== null;
	return { handlers, keeps };
};
