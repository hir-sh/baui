import { type ComponentPropsWithRef, type ReactNode, useId } from "react";

import { classes } from "@/shared/classes";

type MessageProps = ComponentPropsWithRef<"article"> & {
	/** Visible name, also on your own messages. Omit it only for a system note or a draft. */
	sender?: ReactNode;
	/** Details beside the sender, such as a time element. */
	meta?: ReactNode;
	/** Align a message from the current user to the end. */
	outgoing?: boolean;
	/** Show an event, such as a transfer or a closed conversation, as a centered note. */
	system?: boolean;
	/** Portrait beside the bubble. Use alt="" when the sender is visible. */
	avatar?: ReactNode;
	/** Delivery or read state below the bubble, such as "Read". */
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

/** One message in a ChatLog. Set aria-busy while its text streams in. */
const ChatMessage = ({
	actions,
	"aria-describedby": describedBy,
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
			<div className="baui-chat-content" data-tone={held ? "mint" : undefined}>
				<div className="baui-chat-bubble">
					{held && (
						<p className="baui-chat-draft" id={draftId}>
							{draft}
						</p>
					)}
					{[sender, meta].some(Boolean) && (
						<header>
							<bdi>{sender}</bdi>
							{meta}
						</header>
					)}
					<div className="baui-chat-body" dir="auto">
						{children}
					</div>
				</div>
				{details({ actions, error, status })}
			</div>
		</article>
	);
};

export default ChatMessage;
