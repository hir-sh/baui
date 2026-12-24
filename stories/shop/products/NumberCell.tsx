import * as Ui from "../../../src";

/** A number people change right in the table. It saves when they leave the field, and takes back what cannot be. */
export const NumberCell = ({
	label,
	min,
	name,
	onSave,
	step,
	value,
}: {
	label: string;
	min: number;
	name: string;
	onSave: (value: number) => void;
	step: number;
	value: number;
}) => (
	<Ui.Input
		key={value}
		aria-label={label}
		className="shop-number"
		defaultValue={value}
		inputMode="decimal"
		min={min}
		name={name}
		step={step}
		type="number"
		required
		onBlur={({ currentTarget }) => {
			const { validity, valueAsNumber } = currentTarget;
			if (!validity.valid) {
				currentTarget.value = String(value);
			} else if (valueAsNumber !== value) {
				onSave(valueAsNumber);
			}
		}}
		onKeyDown={({ currentTarget, key }) => {
			if (key === "Enter") {
				currentTarget.blur();
			}
		}}
	/>
);
