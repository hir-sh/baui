import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type LogProps = ComponentPropsWithRef<"div"> & {
	/** Open at the newest message and follow new replies until the reader scrolls up. */
	followLatest?: boolean;
};

/** Name the keyboard-scrollable log and append messages in chronological order. */
const ChatLog = ({ children, className, followLatest, tabIndex = 0, ...props }: LogProps) => (
	<div
		className={classes("baui-chat-log", className)}
		data-follow={followLatest}
		role="log"
		tabIndex={tabIndex}
		{...props}
	>
		<div className="baui-chat-history">{children}</div>
	</div>
);

export default ChatLog;
