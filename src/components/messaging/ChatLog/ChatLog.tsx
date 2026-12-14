import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Name the keyboard-scrollable log and append messages in chronological order. */
const ChatLog = ({ className, tabIndex = 0, ...props }: ComponentPropsWithRef<"div">) => (
	<div className={classes("aui-chat-log", className)} role="log" tabIndex={tabIndex} {...props} />
);

export default ChatLog;
