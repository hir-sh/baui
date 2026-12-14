import type { ComponentPropsWithRef, ReactNode } from "react";

export type ChoiceProps = Omit<ComponentPropsWithRef<"input">, "type"> & { label: ReactNode };

const Choice = ({ label, type, ...props }: ChoiceProps & { type: "checkbox" | "radio" | "switch" }) => {
	// A native checkbox exposes its checked state even when used as a switch.
	const control = type === "switch" ? { type: "checkbox", role: "switch" } : { type };
	return (
		<label className="aui-choice" dir={props.dir} lang={props.lang}>
			<input {...props} {...control} />
			<span>{label}</span>
		</label>
	);
};

export default Choice;
