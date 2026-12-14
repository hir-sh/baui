import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";

type FieldProps = Omit<ComponentPropsWithRef<"div">, "children"> & {
	label: ReactNode;
	controlId?: string;
	help?: ReactNode;
	error?: ReactNode;
	children: (control: {
		id: string;
		"aria-describedby": string | undefined;
		"aria-invalid": true | undefined;
	}) => ReactNode;
};

/** Spread the child function's attributes onto one control to link its label, help and error. */
const Field = ({ children, className, controlId, error, help, label, ...props }: FieldProps) => {
	const generatedId = useId();
	const id = controlId ?? generatedId;
	const hasHelp = Boolean(help);
	const hasError = Boolean(error);
	const helpId = hasHelp ? `${id}-help` : undefined;
	const errorId = hasError ? `${id}-error` : undefined;
	const description = [helpId, errorId].filter(Boolean).join(" ");
	return (
		<div {...props} className={classes("baui-field", className)}>
			<label htmlFor={id}>{label}</label>
			{children({ id, "aria-describedby": description || undefined, "aria-invalid": hasError || undefined })}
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
