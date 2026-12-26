import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import Picker from "@/components/forms/Picker";
import { classes } from "@/shared/classes";
import { isGroup, type OptionGroup } from "@/shared/options";

/** One option of a Select. */
export interface SelectOption {
	value: string;
	label: string;
	disabled?: boolean;
}

type SelectProps = ComponentPropsWithRef<"select"> & {
	/** Shown muted until a value is chosen, for single selections. Pair with required to make the choice mandatory. */
	placeholder?: string;
	/** Options as data, rendered before any children. An entry with options becomes a labelled group. */
	options?: readonly (SelectOption | OptionGroup<SelectOption>)[];
} & (
		| { variant?: never; icon?: never; indicator?: never }
		| {
				/** Compact trigger for report controls: a time period or a filter. Needs an icon. */
				variant: "period" | "filter";
				/** Decorative icon at the start of the trigger. */
				icon: ReactNode;
				/** Replace the default chevron, e.g. with a plus for adding a filter. */
				indicator?: ReactElement;
				/** Native multiple selection. Period and filter triggers take a single value. */
				multiple?: false;
				/** Native number of visible rows. Period and filter triggers show one. */
				size?: 1;
		  }
	);

const option = ({ disabled, label, value }: SelectOption) => (
	<option key={value} disabled={disabled} value={value}>
		{label}
	</option>
);

const entry = (item: SelectOption | OptionGroup<SelectOption>) =>
	isGroup(item) ? (
		<optgroup key={item.label} disabled={item.disabled} label={item.label}>
			{item.options.map(option)}
		</optgroup>
	) : (
		option(item)
	);

const none: readonly (SelectOption | OptionGroup<SelectOption>)[] = [];

// The placeholder is the empty value, so it shows until the app or the user picks another. It wins
// over an explicit defaultValue={undefined}, which would otherwise select the first enabled option.
const startEmpty = (placeholder: string | undefined, props: ComponentPropsWithRef<"select">) =>
	placeholder === undefined ||
	props.multiple === true ||
	props.value !== undefined ||
	props.defaultValue !== undefined
		? {}
		: { defaultValue: "" };

const placeholderOption = (placeholder: string | undefined) =>
	placeholder === undefined ? null : (
		<option value="" disabled hidden>
			{placeholder}
		</option>
	);

/**
 * Pass native options or data. Period and filter triggers reserve room for an icon and a stable label width.
 *
 * @use One of a known list of about five to fifteen values, such as a country or a period.
 * @instead Segmented for up to four short ones.
 * @instead Radio when the choices need explaining.
 * @instead Combobox when people have to search.
 * @avoid Yes and No in a list. A Switch or a Checkbox answers with one press.
 */
const Select = ({
	children,
	className,
	icon,
	indicator,
	options = none,
	placeholder,
	variant,
	...props
}: SelectProps): ReactElement => {
	const select = (
		<select {...props} {...startEmpty(placeholder, props)} className={classes("baui-select", className)}>
			{placeholderOption(placeholder)}
			{options.map(entry)}
			{children}
		</select>
	);
	if (variant === undefined) {
		return select;
	}
	return (
		<Picker dir={props.dir} icon={icon} indicator={indicator} variant={variant}>
			{select}
		</Picker>
	);
};

export default Select;
