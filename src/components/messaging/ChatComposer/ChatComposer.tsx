import type { ComponentPropsWithRef, ReactNode, SubmitEvent } from "react";

import Textarea from "@/components/forms/Textarea";
import { classes } from "@/shared/classes";

import { type Field, useDraft } from "./draft";

type ComposerProps = ComponentPropsWithRef<"form"> & {
	/** Visible name of the message field, such as "Reply to Maya". */
	label: ReactNode;
	/** Textarea props; name is required, maxLength enables the count of characters left. */
	field: Field;
	/** Keep the label for assistive technology only, when a heading already names the conversation. */
	hideLabel?: boolean;
	/** Send with Enter and add a line with Shift+Enter, as in most chat apps. Enter waits while send is disabled. */
	submitOnEnter?: boolean;
	/** Disable the field and every action, for example in a closed conversation. */
	disabled?: boolean;
	/** Mark the form busy and block another submission. The draft stays editable. */
	sending?: boolean;
	/** Files or links ready to send, shown above the field. */
	attachments?: ReactNode;
	/** Help below the field, read with it. Help that names a key in a Kbd shows only where people can point precisely, not on phones. */
	hint?: ReactNode;
	/** Characters left, never below 0, when field.maxLength is set, e.g. (left) => `${left} left`. Uses field.value when controlled. */
	remaining?: (left: number) => ReactNode;
};

/** Link the hint and the remaining count to the field after any description it already has. */
const noteIds = (id: string, hint: ReactNode, left: ReactNode, own?: string) => {
	const hasHint = Boolean(hint);
	const hasLeft = Boolean(left);
	const hintId = hasHint ? `${id}-hint` : undefined;
	const leftId = hasLeft ? `${id}-left` : undefined;
	return { hintId, leftId, describedBy: [own, hintId, leftId].filter(Boolean).join(" ") || undefined };
};

const note = (id: string | undefined, text: ReactNode, className?: string) =>
	id !== undefined && (
		<small className={className} id={id}>
			{text}
		</small>
	);

const notes = ({ hintId, leftId }: ReturnType<typeof noteIds>, hint: ReactNode, left: ReactNode) =>
	(hintId ?? leftId) !== undefined && (
		<div className="baui-chat-composer-notes">
			{note(hintId, hint)}
			{note(leftId, left, "baui-chat-composer-left")}
		</div>
	);

/**
 * Reply box under a ChatLog. Pass a form action, a named field and submit or attach buttons as children. They share
 * one frame with the field and end its last line. Where they don't fit beside the text, they take a row below. It
 * takes the width of its container, not of the draft.
 *
 * @use The field to write and send an answer, at the end of a Chat.
 * @instead Textarea for a longer text in a form.
 * @tip Offer two or three short answers as Chips or quiet Buttons above it when most answers are alike.
 * @avoid Showing a sent answer only after the server has replied. Add it to the ChatLog at once.
 */
const ChatComposer = ({
	attachments,
	children,
	className,
	disabled,
	field,
	hideLabel,
	hint,
	label,
	onReset,
	onSubmit,
	remaining,
	sending,
	submitOnEnter = false,
	...props
}: ComposerProps) => {
	const draft = useDraft(field, submitOnEnter);
	const left = field.maxLength === undefined ? undefined : remaining?.(Math.max(0, field.maxLength - draft.length));
	const ids = noteIds(draft.id, hint, left, field["aria-describedby"]);
	const submit = (event: SubmitEvent<HTMLFormElement>) => {
		if (sending === true) {
			event.preventDefault();
			return;
		}
		onSubmit?.(event);
	};
	return (
		<form
			aria-busy={sending}
			className={classes("baui-chat-composer", className)}
			onReset={(event) => {
				draft.reset();
				onReset?.(event);
			}}
			onSubmit={submit}
			{...props}
		>
			<fieldset ref={draft.listen} className="baui-chat-composer-body" disabled={disabled}>
				<label className={hideLabel === true ? "baui-sr" : undefined} htmlFor={draft.id}>
					{label}
				</label>
				<div className="baui-chat-composer-field">
					{Boolean(attachments) && <div className="baui-chat-attachments">{attachments}</div>}
					<Textarea
						rows={1}
						{...field}
						{...draft.fieldProps}
						aria-describedby={ids.describedBy}
						id={draft.id}
					/>
					<div className="baui-chat-composer-actions">{children}</div>
				</div>
				{notes(ids, hint, left)}
			</fieldset>
		</form>
	);
};

export default ChatComposer;
