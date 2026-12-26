import type { ComponentPropsWithRef, ReactElement } from "react";

import Icon from "@/components/foundations/Icon";
import { classes } from "@/shared/classes";
import { groupRole } from "@/shared/content";

type RatingProps = Omit<ComponentPropsWithRef<"fieldset">, "children" | "defaultValue" | "onChange"> & {
	/** Names the question, such as "Rate this order". Leave it out in a FieldGroup, whose visible label asks it. */
	"aria-label"?: string;
	/** Form field name. The form submits the chosen star's number, from 1. */
	name: string;
	/** One distinct name per star, lowest first, such as "1 star" to "5 stars". Their count sets the scale. */
	labels: readonly string[];
	/** The chosen number for a controlled rating, or null for none yet. Pair with onValueChange. */
	value?: number | null;
	/** The number chosen at first. Leave both out to start with no stars. */
	defaultValue?: number;
	/** Receives the number a person chooses. */
	onValueChange?: (value: number) => void;
	/** Asks for a choice before the form submits. */
	required?: boolean;
};

const star = () => (
	<Icon>
		<path d="m12 3.5 2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.9l-5.25 2.7 1-5.8L3.5 9.7l5.9-.9z" />
	</Icon>
);

// A controlled rating checks the star that value names. Otherwise the browser keeps the choice.
const picked = (count: number, value?: number | null, initial?: number) =>
	value === undefined ? { defaultChecked: initial === count } : { checked: value === count };

/**
 * Asks for a score on a short scale, such as feedback on an order or a reply. Each star is a native radio, so the
 * form submits the number and arrow keys choose, with or without scripts.
 *
 * @use A score people give, such as for an order or an answer.
 * @instead Text to show a score somebody else gave.
 * @tip For a visible question, a note or an error, put it into a FieldGroup and leave out aria-label.
 * @avoid Asking for a score without saying of what.
 */
const Rating = ({
	"aria-invalid": invalid,
	className,
	defaultValue,
	labels,
	name,
	onValueChange,
	required,
	value,
	...props
}: RatingProps): ReactElement => (
	<fieldset
		role={groupRole(props["aria-label"], props["aria-labelledby"])}
		{...props}
		className={classes("baui-rating", className)}
		data-invalid={invalid}
	>
		{labels.map((label, index) => (
			<label key={label}>
				<input
					{...picked(index + 1, value, defaultValue)}
					aria-label={label}
					name={name}
					required={required}
					type="radio"
					value={index + 1}
					onChange={() => {
						onValueChange?.(index + 1);
					}}
				/>
				{star()}
			</label>
		))}
	</fieldset>
);

export default Rating;
