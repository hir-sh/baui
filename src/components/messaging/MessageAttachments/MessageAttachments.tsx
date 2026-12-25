import type { PropsWithChildren } from "react";

/** What comes with a message, such as a picture or a Tile, between its text and its time. */
const MessageAttachments = ({ children }: PropsWithChildren) =>
	Boolean(children) && <div className="baui-chat-attached">{children}</div>;

export default MessageAttachments;
