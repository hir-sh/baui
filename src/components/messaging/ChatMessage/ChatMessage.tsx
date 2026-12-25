import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import MessageAttachments from "@/components/messaging/MessageAttachments";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type MessageProps = ComponentPropsWithRef<"article"> & {
	/** Name of the person, shown once above messages in a row. Pass your own name in VisuallyHidden, because the side already shows whose message it is. Omit it only for a system note or a draft. */
	sender?: ReactNode;
	/** Details after the text, such as a time element. The log shows the same time once for messages in a row. */
	meta?: ReactNode;
	/** Align a message from the current user to the end. */
	outgoing?: boolean;
	/** Show an event, such as a transfer or a closed conversation, as a centered note. */
	system?: boolean;
	/** Portrait beside the bubble. Use alt="" when the sender is visible. */
	avatar?: ReactNode;
	/** What comes with the message, under its text: a picture, a link to a file, or a Tile of the product or order it is about. */
	attachments?: ReactNode;
	/** Delivery or read state below the bubble, such as "Read". The log shows the same state once for messages in a row. */
	status?: ReactNode;
	/** Why sending failed. Replaces the status, marks the bubble and needs a retry in actions. */
	error?: ReactNode;
	/** Buttons for this message, such as Retry, Copy or Delete. */
	actions?: ReactNode;
	/** Says that this reply is not sent yet, such as "Suggested reply, waiting for your OK". Frames the text and its actions with a dashed edge and describes the message. */
	draft?: ReactNode;
};

const note = (error: ReactNode, status: ReactNode) => {
	const failed = Boolean(error);
	if (failed) {
		return <p className="baui-chat-error">{error}</p>;
	}
	return Boolean(status) && <small>{status}</small>;
};

const details = ({ actions, error, status }: Pick<MessageProps, "actions" | "error" | "status">) =>
	[actions, error, status].some(Boolean) && (
		<footer className="baui-chat-details">
			{note(error, status)}
			{Boolean(actions) && <div className="baui-chat-actions">{actions}</div>}
		</footer>
	);

const heading = (sender: ReactNode) =>
	filled(sender) && (
		<header>
			<bdi>{sender}</bdi>
		</header>
	);

/**
 * One message in a ChatLog. Set aria-busy while its text streams in. The log moves messages of one person in a row
 * together. Screen readers still hear the name and time of each one.
 *
 * @use One message in a ChatLog, or with `draft` one that waits to be sent.
 * @tip Set `outgoing` for the messages of the person who uses the app.
 * @tip Show what a question is about as a Tile in `attachments`, so nobody has to look it up.
 */
const ChatMessage = ({
	actions,
	"aria-describedby": describedBy,
	attachments,
	avatar,
	children,
	className,
	draft,
	error,
	meta,
	outgoing,
	sender,
	status,
	system,
	...props
}: MessageProps) => {
	const draftId = useId();
	const held = Boolean(draft);
	return (
		<article
			aria-describedby={[describedBy, held && draftId].filter(Boolean).join(" ") || undefined}
			className={classes("baui-chat-message", className)}
			data-draft={held || undefined}
			data-outgoing={outgoing}
			data-system={system}
			{...props}
		>
			{Boolean(avatar) && <span className="baui-chat-avatar">{avatar}</span>}
			<div className="baui-chat-content" data-tone={held ? "warning" : undefined}>
				<div className="baui-chat-bubble">
					{held && (
						<p className="baui-chat-draft" id={draftId}>
							{draft}
						</p>
					)}
					{heading(sender)}
					<div className="baui-chat-body" dir="auto">
						<div className="baui-chat-text">{children}</div>
						<MessageAttachments>{attachments}</MessageAttachments>
						{filled(meta) && <span className="baui-chat-time">{meta}</span>}
					</div>
				</div>
				{details({ actions, error, status })}
			</div>
		</article>
	);
};

export default ChatMessage;
