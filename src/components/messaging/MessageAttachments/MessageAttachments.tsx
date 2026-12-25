import type { PropsWithChildren } from "react";

import { filled } from "@/shared/content";

/** What comes with a message, such as a picture or a Tile, between its text and its time. */
const MessageAttachments = ({ children }: PropsWithChildren) =>
	filled(children) && <div className="baui-chat-attached">{children}</div>;

export default MessageAttachments;
