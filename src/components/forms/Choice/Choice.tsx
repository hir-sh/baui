import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";
import { describedBy, filled, messages } from "@/shared/content";

export type ChoiceProps = Omit<ComponentPropsWithRef<"input">, "type"> & {
	/** Visible name beside the control. The whole row toggles it. */
	label: ReactNode;
	/** Picture between the control and the label, such as an Avatar, an IconTile or the logo of a card. Screen readers skip it, so the label says the same. */
	media?: ReactNode;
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
	media,
	type,
	...props
}: ChoiceProps & { type: "checkbox" | "radio" | "switch" }) => {
	const id = useId();
	const notes = messages(id, description, error);
	// A native checkbox exposes its checked state even when used as a switch.
	const control = type === "switch" ? { type: "checkbox", role: "switch" } : { type };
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
					aria-describedby={describedBy(props["aria-describedby"], notes)}
					aria-invalid={props["aria-invalid"] ?? (filled(error) || undefined)}
				/>
				{filled(media) && (
					<span aria-hidden="true" className="baui-choice-media">
						{media}
					</span>
				)}
				<span>{label}</span>
			</label>
			{notes.map((note) => (
				<small key={note.id} id={note.id} role={note.role}>
					{note.content}
				</small>
			))}
		</div>
	);
};

export default Choice;
