import * as Ui from "../../../src";

/** A number people change right in the table. It saves when they leave the field. */
export const NumberCell = ({
	label,
	name,
	onSave,
	value,
}: {
	label: string;
	name: string;
	onSave: (value: number) => void;
	value: number;
}) => (
	<Ui.Input
		key={value}
		aria-label={label}
		className="shop-number"
		defaultValue={value}
		inputMode="numeric"
		min={0}
		name={name}
		type="number"
		onBlur={({ currentTarget }) => {
			const next = currentTarget.valueAsNumber;
			if (next >= 0 && next !== value) {
				onSave(next);
			}
		}}
		onKeyDown={({ currentTarget, key }) => {
			if (key === "Enter") {
				currentTarget.blur();
			}
		}}
	/>
);
