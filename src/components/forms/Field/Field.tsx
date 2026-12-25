import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";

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
 * @instead Checkbox by itself. It brings its own label, and so do Switch and Radio.
 * @tip Keep the label to a few words and put rules into `help` before people get them wrong. Mark what is optional,
 * not everything that is required.
 */
const Field = ({ children, className, controlId, error, help, label, required, ...props }: FieldProps) => {
	const generatedId = useId();
	const id = controlId ?? generatedId;
	const hasHelp = Boolean(help);
	const hasError = Boolean(error);
	const helpId = hasHelp ? `${id}-help` : undefined;
	const errorId = hasError ? `${id}-error` : undefined;
	const description = [helpId, errorId].filter(Boolean).join(" ");
	return (
		<div {...props} className={classes("baui-field", className)}>
			<label htmlFor={id}>
				{label}
				{required === true ? (
					<span aria-hidden="true" className="baui-field-required">
						*
					</span>
				) : null}
			</label>
			{children({
				id,
				"aria-describedby": description || undefined,
				"aria-invalid": flag(hasError),
				required: flag(required),
			})}
			{hasHelp && <small id={helpId}>{help}</small>}
			{hasError && (
				<small id={errorId} role="alert">
					{error}
				</small>
			)}
		</div>
	);
};

export default Field;
