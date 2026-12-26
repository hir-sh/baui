import { type ComponentPropsWithRef, type ReactElement } from "react";

import SliderTrack, { type SliderScale } from "@/components/inputs/SliderTrack";
import { useControlled } from "@/hooks/useControlled";
import { useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";
import { onStep, shareOf } from "@/shared/reading";

type Native = Omit<ComponentPropsWithRef<"input">, "children" | "defaultValue" | "type" | "value" | keyof SliderScale>;

type SliderProps = Native &
	SliderScale & {
		/** The value when you keep the state. Pair with onValueChange. */
		value?: number;
		/** The first value when the slider keeps its own state. Defaults to min. */
		defaultValue?: number;
		/** Receives each new value while people move the knob. */
		onValueChange?: ((value: number) => void) | undefined;
	};

/**
 * A native range input with its value above the track. Props and ref reach the input, className and style the element
 * around it.
 *
 * @use A number people try out, where near enough is good enough, such as a monthly goal, a budget or a volume.
 * @instead RangeSlider for a lowest and a highest value.
 * @instead NumberField for an exact number or a small count.
 * @instead Radio for a few steps with a name.
 * @tip Put it into a Field and give the ends a text with `marks`.
 * @tip Show what the value leads to right beside it, such as the day a goal is reached.
 * @avoid A number people know exactly, such as an age. Typing it is faster.
 */
const Slider = ({
	className,
	defaultValue,
	formatValue = String,
	hideValue,
	marks,
	max = 100,
	min = 0,
	onChange,
	onValueChange,
	ref,
	step = 1,
	style,
	value,
	...props
}: SliderProps): ReactElement => {
	const [chosen, setChosen] = useControlled<number>(value, () => defaultValue ?? min, onValueChange);
	const [, attach] = useField(ref, () => {
		setChosen(defaultValue ?? min);
	});
	const current = onStep({ max, min, step, value: chosen });
	const share = shareOf({ max, min, value: current });
	const input = (
		<input
			{...props}
			ref={attach}
			aria-valuetext={formatValue(current)}
			max={max}
			min={min}
			step={step}
			type="range"
			value={current}
			onChange={chain((event) => {
				setChosen(event.currentTarget.valueAsNumber);
			}, onChange)}
		/>
	);
	return (
		<span className={classes("baui-slider", className)} style={style}>
			<SliderTrack
				{...{ hideValue, marks, max, min }}
				filled={[0, share]}
				knobs={[{ id: 1, input, share }]}
				text={formatValue(current)}
			/>
		</span>
	);
};

export default Slider;
