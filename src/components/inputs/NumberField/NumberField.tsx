import { type ComponentPropsWithRef, type ReactElement } from "react";

import IconButton from "@/components/actions/IconButton";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import { enter, useField } from "@/hooks/useField";
import { useFieldValue } from "@/hooks/useFieldValue";
import { chain } from "@/shared/events";
import { onStep } from "@/shared/reading";

type NumberFieldProps = Omit<
	ComponentPropsWithRef<"input">,
	"children" | "defaultValue" | "max" | "min" | "step" | "type" | "value"
> & {
	/** Accessible name of the minus button, such as "Fewer guests". */
	decreaseLabel: string;
	/** Accessible name of the plus button, such as "More guests". */
	increaseLabel: string;
	/** Lowest number. The minus button stops there. */
	min?: number;
	/** Highest number. The plus button stops there. */
	max?: number;
	/** What a press adds or takes away. Defaults to 1. */
	step?: number;
	/** The number when you keep the state, or null while the field is empty. Pair with onValueChange. */
	value?: number | null;
	/** The first number when the field keeps its own state. Leave it out to start empty. */
	defaultValue?: number;
	/** Receives each new number, and null once people clear the field. */
	onValueChange?: ((value: number | null) => void) | undefined;
	/** Fill the row, like the other fields of a form. Otherwise the field is as wide as a number needs. */
	fullWidth?: boolean;
};

const numberOf = ({ valueAsNumber }: HTMLInputElement) => (Number.isNaN(valueAsNumber) ? null : valueAsNumber);

interface StepProps {
	disabled: boolean;
	input: HTMLInputElement | null;
	label: string;
	/** The number reached the end of what is allowed. The button stays in place, so focus stays on it. */
	last: boolean;
	toward: "stepDown" | "stepUp";
}

// The arrow keys do the same in the field, so the buttons are no stops of their own.
const step = ({ disabled, input, label, last, toward }: StepProps) => (
	<IconButton
		aria-disabled={last || undefined}
		aria-label={label}
		disabled={disabled}
		tabIndex={-1}
		variant="quiet"
		onClick={() => {
			if (input && !last) {
				enter(input, (field) => {
					field[toward]();
				});
			}
		}}
	>
		<Icon>
			<path d={toward === "stepUp" ? "M12 6v12M6 12h12" : "M6 12h12"} />
		</Icon>
	</IconButton>
);

type Limits = Pick<NumberFieldProps, "max" | "min" | "step">;

// The browser counts its steps from the lowest number, so the highest one may lie between two of them.
const highest = ({ max = Infinity, min = -Infinity, step: by = 1 }: Limits) =>
	Number.isFinite(max - min) ? onStep({ max, min, step: by, value: max }) : max;

// Past the lowest or highest number the button stops. An empty field stops neither.
const ends = (at: number | null, limits: Limits) => ({
	down: at !== null && at <= (limits.min ?? -Infinity),
	up: at !== null && at >= highest(limits),
});

/**
 * A native number input between a minus and a plus button. Props and ref reach the input.
 *
 * @use A small count that people change by a few, such as guests, pieces or licenses.
 * @instead Slider where near enough is good enough.
 * @instead Input with `inputMode="decimal"` for an amount of money or a measurement that people type.
 * @tip Set `min` and `max`, so the buttons stop where the order does.
 * @avoid A number nobody counts with, such as a postal code or a card number.
 */
const NumberField = ({
	decreaseLabel,
	defaultValue,
	fullWidth = false,
	increaseLabel,
	onChange,
	onValueChange,
	ref,
	value,
	...props
}: NumberFieldProps): ReactElement => {
	const [current, setCurrent, restore] = useFieldValue<number | null>({
		defaultValue,
		empty: null,
		onValueChange,
		value,
	});
	const [input, attach] = useField(ref, restore);
	// useControlled takes null for a missing prop, but here it means an empty field.
	const shown = value === null ? null : current;
	const last = ends(shown, props);
	const shared = { disabled: Boolean(props.disabled) || Boolean(props.readOnly), input };
	return (
		<span className="baui-number-field" data-full-width={fullWidth || undefined} dir={props.dir} lang={props.lang}>
			{step({ ...shared, label: decreaseLabel, last: last.down, toward: "stepDown" })}
			<Input
				inputMode="numeric"
				{...props}
				ref={attach}
				type="number"
				value={shown ?? ""}
				onChange={chain((event) => {
					setCurrent(numberOf(event.currentTarget));
				}, onChange)}
			/>
			{step({ ...shared, label: increaseLabel, last: last.up, toward: "stepUp" })}
		</span>
	);
};

export default NumberField;
