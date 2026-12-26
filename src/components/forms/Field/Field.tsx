import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import FieldFrame from "@/components/forms/FieldFrame";
import { classes } from "@/shared/classes";
import { describedBy, filled, messages } from "@/shared/content";

type FieldProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
	/** Visible label, linked to the control. */
	label: ReactNode;
	/** Id for the control when another element must point to it. Defaults to a generated id. */
	controlId?: string;
	/** Guidance under the label that the control announces as its description. */
	help?: ReactNode;
	/** Correction for an invalid value. Marks the control invalid and announces the message with the help. */
	error?: ReactNode;
	/** Mark the field as required. The label gets an asterisk that screen readers skip; spread the control attributes onto a control that supports required. */
	required?: boolean;
	/** Render one control from these attributes: id, description, invalid and required state. */
	children: (control: {
		id: string;
		"aria-describedby": string | undefined;
		"aria-invalid": true | undefined;
		required: true | undefined;
	}) => ReactNode;
};

// Native boolean attributes, left out when false.
const flag = (value: boolean | undefined) => (value === true ? true : undefined);

/**
 * Spread the child function's attributes onto one control to link its label, help and error.
 *
 * @use Every input with a label, together with its help and its error.
 * @instead FieldGroup for one question with several controls, such as a set of radios.
 * @instead Checkbox by itself. It brings its own label, and so do Switch and Radio.
 * @tip Keep the label to a few words and put rules into `help` before people get them wrong. Mark what is optional, not
 * everything that is required.
 * @avoid A placeholder in place of the label. It is gone once people type.
 */
const Field = ({ children, className, controlId, error, help, label, required, ...props }: FieldProps) => {
	const generatedId = useId();
	const id = controlId ?? generatedId;
	const notes = messages(id, help, error);
	return (
		<div {...props} className={classes("baui-field", className)}>
			<FieldFrame label={label} labelFor={id} notes={notes} required={required}>
				{children({
					id,
					"aria-describedby": describedBy(undefined, notes),
					"aria-invalid": flag(filled(error)),
					required: flag(required),
				})}
			</FieldFrame>
		</div>
	);
};

export default Field;
