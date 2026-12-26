import { type ComponentPropsWithRef, type ReactElement, type ReactNode, useId } from "react";

import FieldFrame from "@/components/forms/FieldFrame";
import { classes } from "@/shared/classes";
import { describedBy, filled, messages } from "@/shared/content";

type FieldGroupProps = Omit<ComponentPropsWithRef<"fieldset">, "children"> & {
	/** Visible question or name of the group, such as "Delivery". It is the legend of the fieldset. */
	label: ReactNode;
	/** Guidance between the label and the controls. Screen readers read it with the label. */
	help?: ReactNode;
	/** Mark the question as required. The label gets an asterisk that screen readers skip, so set required on the radios, too. For checkboxes the browser has no such rule: say in help how many to pick, and check it when the form is sent. */
	required?: boolean;
	/** Place the choices below each other, the default, or side by side as long as they fit. Fields in a row share its width. */
	layout?: "column" | "row";
} & (
		| {
				error?: undefined;
				/** The controls. When the group can have an error, a function that spreads its attributes onto each of them. */
				children: ReactNode;
		  }
		| {
				/** Correction below the controls. Screen readers read it at once and again with the label. */
				error?: ReactNode;
				/** The controls. When the group can have an error, a function that spreads its attributes onto each of them. */
				children: (control: { "aria-invalid": true | undefined }) => ReactNode;
		  }
	);

/**
 * One question with several controls, as a native fieldset. It looks like a Field.
 *
 * @use A question that takes several controls to answer: a set of Radio, Checkbox or Switch, a Rating, or an address in
 * three fields.
 * @instead Field for a single control.
 * @instead ChipGroup for a few short answers without a note or an error.
 * @instead FilterBar for what filters a list.
 * @tip Leave aria-label off a Segmented, a Rating or a ChipGroup in it. The label of the group names them.
 * @tip Give an error about one Field to that Field, so it stands right below it.
 * @tip Ask in the label and answer in the choices: "How should it arrive?" with "By van" and "By post".
 * @avoid Putting one around a whole form. A Heading names that.
 */
const FieldGroup = ({
	"aria-describedby": describes,
	children,
	className,
	error,
	help,
	label,
	layout,
	required,
	...props
}: FieldGroupProps): ReactElement => {
	const id = useId();
	const notes = messages(id, help, error);
	return (
		<fieldset
			{...props}
			aria-describedby={describedBy(describes, notes)}
			className={classes("baui-field baui-field-group", className)}
		>
			<FieldFrame label={label} notes={notes} required={required}>
				<div className="baui-field-set" data-layout={layout}>
					{typeof children === "function"
						? children({ "aria-invalid": filled(error) ? true : undefined })
						: children}
				</div>
			</FieldFrame>
		</fieldset>
	);
};

export default FieldGroup;
