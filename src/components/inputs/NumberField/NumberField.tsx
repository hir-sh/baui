import { type ComponentPropsWithRef, type ReactElement } from "react";

import IconButton from "@/components/actions/IconButton";
import Input from "@/components/forms/Input";
import Icon from "@/components/foundations/Icon";
import { useControlled } from "@/hooks/useControlled";
import { enter, useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";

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

// Past the lowest or highest number the button stops. An empty field stops neither.
const ends = (at: number | null, { max = Infinity, min = -Infinity }: Pick<NumberFieldProps, "max" | "min">) => ({
	down: at !== null && at <= min,
	up: at !== null && at >= max,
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
	className,
	decreaseLabel,
	defaultValue,
	fullWidth = false,
	increaseLabel,
	onChange,
	onValueChange,
	ref,
	style,
	value,
	...props
}: NumberFieldProps): ReactElement => {
	const [current, setCurrent] = useControlled<number | null>(value, () => defaultValue ?? null, onValueChange);
	const [input, attach] = useField(ref, () => {
		setCurrent(defaultValue ?? null);
	});
	// useControlled takes null for a missing prop, but here it means an empty field.
	const shown = value === null ? null : current;
	const last = ends(shown, props);
	const shared = { disabled: Boolean(props.disabled) || Boolean(props.readOnly), input };
	return (
		<span
			className={classes("baui-number-field", className)}
			data-full-width={fullWidth || undefined}
			style={style}
		>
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
