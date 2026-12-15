import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";

export type ChoiceProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
	/** Visible name beside the control. The whole row toggles it. */
	label: ReactNode;
	/** Supporting text below the label. The control announces it as its description. */
	description?: ReactNode;
	/** Correction below the label. Marks the control invalid and announces the message. */
	error?: ReactNode;
	/** Style or reference the whole clickable row. Input props and ref stay on the control. */
	labelProps?: Omit<ComponentPropsWithRef<"label">, "htmlFor" | "children">;
};

const Choice = ({
	description,
	error,
	label,
	labelProps,
	type,
	...props
}: ChoiceProps & { type: "checkbox" | "radio" | "switch" }) => {
	const id = useId();
	// A native checkbox exposes its checked state even when used as a switch.
	const control = type === "switch" ? { type: "checkbox", role: "switch" } : { type };
	const messages = [
		{ id: `${id}-note`, content: description, role: undefined },
		{ id: `${id}-error`, content: error, role: "alert" },
	].filter(({ content }) => Boolean(content));
	const described = [props["aria-describedby"], ...messages.map((message) => message.id)].filter(Boolean);
	// Keep one structure so adding a message never remounts the input and loses its state.
	return (
		<div className="baui-choice-field" dir={props.dir} lang={props.lang}>
			<label
				dir={props.dir}
				lang={props.lang}
				{...labelProps}
				className={classes("baui-choice", labelProps?.className)}
			>
				<input
					{...props}
					{...control}
					aria-describedby={described.join(" ") || undefined}
					aria-invalid={props["aria-invalid"] ?? (Boolean(error) || undefined)}
				/>
				<span>{label}</span>
			</label>
			{messages.map((message) => (
				<small key={message.id} id={message.id} role={message.role}>
					{message.content}
				</small>
			))}
		</div>
	);
};

export default Choice;
