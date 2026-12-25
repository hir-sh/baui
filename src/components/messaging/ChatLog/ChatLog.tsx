import { type ComponentPropsWithRef, type ReactNode, useState } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { chain } from "@/shared/events";

import { watchGroups } from "./grouping";

type LogProps = ComponentPropsWithRef<"div"> & {
	/** Open at the newest message and follow new replies until the reader scrolls up. A draft taller than the log opens at its start. */
	followLatest?: boolean;
	/** Content above the oldest message, such as a button that loads earlier messages. */
	earlier?: ReactNode;
	/** Activity after the newest message, such as "Avery is typing". */
	typing?: ReactNode;
	/** Text of a button that jumps to the newest message, such as "Latest messages". It first shows after a scroll that ends more than half the log's height away from that message. */
	latestLabel?: string;
};

// A log that follows replies scrolls from the end, so its newest message is at 0 and older ones are negative.
const newest = (log: HTMLElement, follow: boolean | undefined) =>
	follow === true ? 0 : log.scrollHeight - log.clientHeight;

// The button goes away at the newest message, so focus moves to the log.
const jump = (log: HTMLElement, follow: boolean | undefined) => {
	log.scrollTop = newest(log, follow);
	log.focus({ preventScroll: true });
};

/**
 * Name the keyboard-scrollable log and append messages in chronological order. Headings between messages mark dates.
 * Set aria-busy while earlier messages load. Messages of one person in a row stand close together and show the name,
 * portrait and a repeated time or status once. It takes the width of its container, not of its messages. Its edges
 * fade into the space above and below, so keep the gap that Chat gives it and put extra padding on the container.
 *
 * @use The messages of a Chat.
 */
const ChatLog = ({
	children,
	className,
	earlier,
	followLatest,
	latestLabel,
	onScroll,
	tabIndex = 0,
	typing,
	...props
}: LogProps) => {
	// The log while its reader is away from the newest message.
	const [away, setAway] = useState<HTMLElement>();
	return (
		<div
			className={classes("baui-chat-log", className)}
			data-follow={followLatest}
			role="log"
			tabIndex={tabIndex}
			onScroll={chain(({ currentTarget: log }) => {
				setAway(newest(log, followLatest) - log.scrollTop > log.clientHeight / 2 ? log : undefined);
			}, onScroll)}
			{...props}
		>
			<div ref={watchGroups} className="baui-chat-history">
				{Boolean(earlier) && <div className="baui-chat-earlier">{earlier}</div>}
				{children}
				{Boolean(typing) && <p className="baui-chat-typing">{typing}</p>}
				{away && filled(latestLabel) && (
					<div aria-live="off" className="baui-chat-latest">
						<Button
							variant="secondary"
							onClick={() => {
								jump(away, followLatest);
							}}
						>
							<span>{latestLabel}</span>
							<span aria-hidden="true" className="baui-chevron" />
						</Button>
					</div>
				)}
			</div>
		</div>
	);
};

export default ChatLog;
