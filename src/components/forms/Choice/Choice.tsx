import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

export type ChoiceProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
	label: ReactNode;
	/** Style or reference the whole clickable row. Input props and ref stay on the control. */
	labelProps?: Omit<ComponentPropsWithRef<"label">, "htmlFor" | "children">;
};

const Choice = ({ label, labelProps, type, ...props }: ChoiceProps & { type: "checkbox" | "radio" | "switch" }) => {
	// A native checkbox exposes its checked state even when used as a switch.
	const control = type === "switch" ? { type: "checkbox", role: "switch" } : { type };
	return (
		<label
			dir={props.dir}
			lang={props.lang}
			{...labelProps}
			className={classes("baui-choice", labelProps?.className)}
		>
			<input {...props} {...control} />
			<span>{label}</span>
		</label>
	);
};

export default Choice;
