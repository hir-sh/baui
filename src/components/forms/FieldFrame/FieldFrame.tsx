import type { ReactElement, ReactNode } from "react";

import type { messages } from "@/shared/content";

type Notes = ReturnType<typeof messages<ReactNode>>;

interface FieldFrameProps {
	/** The control, or the set of them. */
	children: ReactNode;
	label: ReactNode;
	/** Id of the one control that the label names. Without it the label is the legend of a fieldset. */
	labelFor?: string;
	/** The note and the error. */
	notes: Notes;
	required: boolean | undefined;
}

const lines = (notes: Notes) =>
	notes.map(({ content, id, role }) => (
		<small key={id} id={id} role={role}>
			{content}
		</small>
	));

/**
 * What a Field and a FieldGroup have in common: the label with its mark, the controls, the note and the error. The note
 * of a group comes before its choices. After them it would look like the note of the last one.
 */
const FieldFrame = ({ children, label, labelFor, notes, required }: FieldFrameProps): ReactElement => {
	const name = (
		<>
			{label}
			{required === true && (
				<span aria-hidden="true" className="baui-field-required">
					*
				</span>
			)}
		</>
	);
	const help = lines(notes.filter(({ role }) => role === undefined));
	const group = labelFor === undefined;
	return (
		<>
			{group ? <legend>{name}</legend> : <label htmlFor={labelFor}>{name}</label>}
			{group && help}
			{children}
			{!group && help}
			{lines(notes.filter(({ role }) => role !== undefined))}
		</>
	);
};

export default FieldFrame;
