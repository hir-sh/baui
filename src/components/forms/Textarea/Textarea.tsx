import { type ComponentPropsWithRef, type ReactElement, useCallback, useId, useState } from "react";

import { useField } from "@/hooks/useField";
import { classes } from "@/shared/classes";
import { describedBy } from "@/shared/content";
import { chain } from "@/shared/events";
import { shareRef } from "@/shared/refs";

type TextareaProps = ComponentPropsWithRef<"textarea"> & {
	/** Shows below the field how much is written, such as (length, max) => `${length} of ${max}`. Max is the maxLength. Needs scripts to count along. Set it from the start: adding it later creates the field anew. */
	countLabel?: ((length: number, max: number | undefined) => string) | undefined;
};

/**
 * Set rows for a fixed initial height or omit it to grow with the content.
 *
 * @use Text of more than one line, such as a note.
 * @instead Input for one line.
 * @instead ChatComposer to answer in a conversation.
 * @tip With a `maxLength` show `countLabel`, so nobody wonders why the field takes no more.
 * @avoid Two lines for a long answer. The height says how much people should write.
 */
const Textarea = ({ className, countLabel, onChange, ref, ...props }: TextareaProps): ReactElement => {
	const id = useId();
	const [typed, setTyped] = useState(props.defaultValue ?? "");
	// People may write before the scripts of the page run.
	const read = useCallback(
		(node: HTMLTextAreaElement) => {
			setTyped(node.value);
			return shareRef(ref, node);
		},
		[ref, setTyped],
	);
	const [, attach] = useField(read, () => {
		setTyped(props.defaultValue ?? "");
	});
	const field = (
		<textarea
			{...props}
			ref={attach}
			aria-describedby={describedBy(props["aria-describedby"], countLabel ? [{ id }] : [])}
			className={classes("baui-textarea", className)}
			onChange={chain(({ currentTarget }) => {
				setTyped(currentTarget.value);
			}, onChange)}
		/>
	);
	return countLabel ? (
		<div className="baui-textarea-count">
			{field}
			<span id={id}>{countLabel(String(props.value ?? typed).length, props.maxLength)}</span>
		</div>
	) : (
		field
	);
};

export default Textarea;
