import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type LogProps = ComponentPropsWithRef<"div"> & {
	/** Open at the newest message and follow new replies until the reader scrolls up. */
	followLatest?: boolean;
	/** Content above the oldest message, such as a button that loads earlier messages. */
	earlier?: ReactNode;
	/** Activity after the newest message, such as "Avery is typing". */
	typing?: ReactNode;
};

/**
 * Name the keyboard-scrollable log and append messages in chronological order.
 * Headings between messages mark dates. Set aria-busy while earlier messages load.
 * It takes the width of its container, not of its messages. Its edges fade into the space above and below,
 * so keep the gap that Chat gives it and put extra padding on the container.
 */
const ChatLog = ({ children, className, earlier, followLatest, tabIndex = 0, typing, ...props }: LogProps) => (
	<div
		className={classes("baui-chat-log", className)}
		data-follow={followLatest}
		role="log"
		tabIndex={tabIndex}
		{...props}
	>
		<div className="baui-chat-history">
			{Boolean(earlier) && <div className="baui-chat-earlier">{earlier}</div>}
			{children}
			{Boolean(typing) && <p className="baui-chat-typing">{typing}</p>}
		</div>
	</div>
);

export default ChatLog;
