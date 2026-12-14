import { type ComponentPropsWithRef, type ReactNode } from "react";

import { classes } from "@/shared/classes";

type MessageProps = ComponentPropsWithRef<"article"> & {
	sender: ReactNode;
	meta?: ReactNode;
	outgoing?: boolean;
};

/** Include a visible sender even for outgoing messages. Pass a time element as meta. */
const ChatMessage = ({ children, className, meta, outgoing, sender, ...props }: MessageProps) => (
	<article className={classes("baui-chat-message", className)} data-outgoing={outgoing} {...props}>
		<header>
			<bdi>{sender}</bdi>
			{meta}
		</header>
		<div dir="auto">{children}</div>
	</article>
);

export default ChatMessage;
