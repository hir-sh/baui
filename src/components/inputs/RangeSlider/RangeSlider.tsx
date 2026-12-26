import { type ComponentPropsWithRef, type MouseEvent, type ReactElement, useState } from "react";

import SliderTrack, { type SliderKnob, type SliderScale } from "@/components/inputs/SliderTrack";
import { useControlled } from "@/hooks/useControlled";
import { enter } from "@/hooks/useField";
import { useFormReset } from "@/hooks/useFormReset";
import { classes } from "@/shared/classes";
import { groupRole } from "@/shared/content";
import { onStep, shareOf } from "@/shared/reading";

// Not exported: the two numbers are all there is to know.
type SliderRange = readonly [low: number, high: number];

type RangeSliderProps = Omit<ComponentPropsWithRef<"fieldset">, "children" | "defaultValue" | "name"> &
	SliderScale & {
		/** Accessible names of the two knobs, such as "Lowest price" and "Highest price". */
		labels: readonly [low: string, high: string];
		/** Form field names of the two values, such as "price-from" and "price-to". */
		names?: readonly [low: string, high: string] | undefined;
		/** Both values when you keep the state. Pair with onValueChange. */
		value?: SliderRange;
		/** The first values when the slider keeps its own state. Defaults to the whole range. */
		defaultValue?: SliderRange;
		/** Receives both values, the lower one first, while people move a knob. */
		onValueChange?: ((value: SliderRange) => void) | undefined;
		/** Text of both values. Defaults to the two with a dash between them. */
		formatRange?: ((low: string, high: string) => string) | undefined;
		/** How many things there are at each step of the scale, from the lowest to the highest, such as homes by price. Drawn as bars above the track. */
		distribution?: readonly number[];
	};

const dash = (low: string, high: string) => `${low} – ${high}`;

const bars = (counts: readonly number[], [low, high]: SliderRange) => {
	const most = Math.max(...counts, 1);
	return (
		<span aria-hidden="true" className="baui-slider-bars">
			{Array.from(counts, (count, index) => {
				const middle = (index + 0.5) / counts.length;
				const style = { blockSize: `${String((count / most) * 100)}%` };
				return <span key={index} data-in={(middle >= low && middle <= high) || undefined} style={style} />;
			})}
		</span>
	);
};

// Only the knobs take pointers, or the upper input would cover the lower one. A click beside them moves the nearer knob,
// which then reports its new value like after any native change. It is a click, so a swipe over the track only scrolls.
const moveNearer = (event: MouseEvent<HTMLElement>, [low, high]: SliderRange) => {
	const [first, last] = event.currentTarget.querySelectorAll("input");
	if (event.target !== event.currentTarget || !last || first?.matches(":enabled") !== true) {
		return;
	}
	const { left, right, width } = first.getBoundingClientRect();
	const { blockSize, direction } = getComputedStyle(first);
	// The native knob is as wide as the input is high, and its middle stops half a knob before the ends.
	const size = parseFloat(blockSize);
	const along = direction === "rtl" ? right - event.clientX : event.clientX - left;
	const share = (along - size / 2) / (width - size);
	const nearer = Math.abs(share - low) < Math.abs(share - high) || share < low ? first : last;
	const [min, max] = [Number(nearer.min), Number(nearer.max)];
	nearer.focus();
	enter(nearer, (input) => {
		input.valueAsNumber = min + share * (max - min);
	});
};

const scaleOf = ({ max = 100, min = 0, step = 1 }: Partial<Record<"max" | "min" | "step", number | undefined>>) => ({
	max,
	min,
	step,
});

type ThumbsProps = Pick<RangeSliderProps, "labels" | "names"> &
	Required<Pick<SliderScale, "max" | "min" | "step">> & {
		attach: (input: HTMLInputElement | null) => void;
		range: SliderRange;
		setRange: (range: SliderRange) => void;
		text: (value: number) => string;
	};

const thumbs = (
	{ attach, labels, names, range, setRange, text, ...scale }: ThumbsProps,
	shares: SliderRange,
): SliderKnob[] => {
	const [low, high] = range;
	return ([0, 1] as const).map((index) => ({
		id: index,
		input: (
			<input
				{...scale}
				ref={index === 0 ? attach : undefined}
				aria-label={labels[index]}
				aria-valuetext={text(range[index])}
				name={names?.[index]}
				type="range"
				value={range[index]}
				onChange={({ currentTarget: { valueAsNumber: next } }) => {
					setRange(index === 0 ? [Math.min(next, high), high] : [low, Math.max(next, low)]);
				}}
			/>
		),
		share: shares[index],
	}));
};

/**
 * Two native range inputs on one track. They never pass each other.
 *
 * @use A lowest and a highest value to filter by, such as a price or a size.
 * @instead Slider for one value.
 * @instead PeriodPicker for a stretch of time.
 * @tip Put it into a FieldGroup, whose label names both knobs, and leave out aria-label.
 * @tip Show with `distribution` where most things are, so nobody lands on an empty list.
 * @avoid A scale on which nearly everything sits in the first tenth. End it earlier and write "or more" on the last mark.
 */
const RangeSlider = ({
	className,
	defaultValue,
	distribution,
	formatRange = dash,
	formatValue: text = String,
	hideValue,
	labels,
	marks,
	max,
	min,
	names,
	onValueChange,
	step,
	value,
	...props
}: RangeSliderProps): ReactElement => {
	const scale = scaleOf({ max, min, step });
	const initial: SliderRange = defaultValue ?? [scale.min, scale.max];
	const [chosen, setRange] = useControlled<SliderRange>(value, () => initial, onValueChange);
	const [input, setInput] = useState<HTMLInputElement | null>(null);
	useFormReset(input, () => {
		setRange(initial);
	});
	const range: SliderRange = [onStep({ ...scale, value: chosen[0] }), onStep({ ...scale, value: chosen[1] })];
	const [low, high] = range;
	const shares: SliderRange = [shareOf({ ...scale, value: low }), shareOf({ ...scale, value: high })];
	return (
		<fieldset
			role={groupRole(props["aria-label"], props["aria-labelledby"])}
			{...props}
			className={classes("baui-slider baui-range-slider", className)}
		>
			<SliderTrack
				{...{ hideValue, marks, max: scale.max, min: scale.min }}
				data-crowded={shares[0] > 0.5 || undefined}
				filled={shares}
				knobs={thumbs({ ...scale, attach: setInput, labels, names, range, setRange, text }, shares)}
				scene={distribution && bars(distribution, shares)}
				text={formatRange(text(low), text(high))}
				onClick={(event) => {
					moveNearer(event, shares);
				}}
			/>
		</fieldset>
	);
};

export default RangeSlider;
