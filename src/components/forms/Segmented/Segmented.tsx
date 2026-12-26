import { type ComponentPropsWithRef, type ReactElement, type ReactNode, useId } from "react";

import Radio from "@/components/forms/Radio";
import { classes } from "@/shared/classes";
import { groupRole } from "@/shared/content";

/** One choice in a Segmented control. */
export interface Segment {
	value: string;
	label: ReactNode;
	disabled?: boolean;
	/** Name an icon-only segment. */
	"aria-label"?: string;
}

type SegmentedProps = Omit<ComponentPropsWithRef<"fieldset">, "defaultValue" | "name"> & {
	/** Segments as data, rendered as radios before any children. */
	options?: readonly Segment[];
	/** With options, the radio name and submitted key, generated when left out so the radios always form one group. With Radio children only, the fieldset's native name. */
	name?: string | undefined;
	/** The checked segment when you control the state. Pair with onValueChange. */
	value?: string;
	/** The segment checked at first when the group keeps its own state, compared as text with each option value. */
	defaultValue?: string | number | readonly string[] | undefined;
	/** Called with a segment's value when the user checks it. */
	onValueChange?: (value: string) => void;
};

const none: readonly Segment[] = [];

// Controlled groups follow value; others start from defaultValue and keep native state.
const checkedState = (segment: string, value: string | undefined, defaultValue: string | undefined) =>
	value === undefined ? { defaultChecked: defaultValue === segment } : { checked: value === segment };

/**
 * Name the fieldset with aria-label or aria-labelledby, or put it in a FieldGroup, whose visible label names it. Pass
 * options, or Radio children with a shared name.
 *
 * @use Two to four short options of which one is on, such as Day, Week and Month.
 * @instead Tabs for the parts of one record.
 * @instead Select for more or longer options.
 * @instead Switch for on and off.
 * @tip For a visible question, a note or an error, put it into a FieldGroup and leave out aria-label.
 * @avoid Long labels. One or two words fit on a phone.
 */
const Segmented = ({
	"aria-invalid": invalid,
	children,
	className,
	defaultValue,
	name,
	onValueChange,
	options = none,
	value,
	...props
}: SegmentedProps): ReactElement => {
	const generatedId = useId();
	const group = name === undefined || name === "" ? generatedId : name;
	const initial = defaultValue === undefined ? undefined : String(defaultValue);
	return (
		<fieldset
			role={groupRole(props["aria-label"], props["aria-labelledby"])}
			{...props}
			className={classes("baui-segmented", className)}
			data-invalid={invalid}
			name={options.length === 0 ? name : undefined}
		>
			{options.map(({ value: segment, ...option }) => (
				<Radio
					key={segment}
					aria-invalid={invalid}
					{...option}
					{...checkedState(segment, value, initial)}
					name={group}
					value={segment}
					onChange={() => onValueChange?.(segment)}
				/>
			))}
			{children}
		</fieldset>
	);
};

export default Segmented;
