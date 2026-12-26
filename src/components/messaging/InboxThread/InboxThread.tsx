import type { ComponentPropsWithRef, KeyboardEvent, ReactNode } from "react";

import Badge from "@/components/data/Badge";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";
import { chain } from "@/shared/events";
import { rove } from "@/shared/rove";

type ThreadProps = ComponentPropsWithRef<"a"> & {
	/** Address of the conversation this row opens. */
	href: string;
	/** Name of the person or group, shown first. */
	sender: ReactNode;
	/** Portrait before the text, 60 px in every row whatever its own size. Use alt="" because the sender is visible. */
	avatar?: ReactNode;
	/** Time of the latest message, such as a time element, at the end of the first line. */
	meta?: ReactNode;
	/** Number of unread messages, in place of the unreadLabel dot. Zero, false and empty render nothing. */
	count?: ReactNode;
	/** Replaces the spoken number when it alone is unclear, so include the number: "2 unread". */
	countLabel?: string;
	/** Marks the thread as unread with a dot when there is no number to show. Screen readers hear the label, such as "Unread". */
	unreadLabel?: string;
	/** Where the conversation stands, such as a Badge "Waiting", under the preview. Keep it free of controls, because it sits in the link. */
	status?: ReactNode;
	/** Checkbox before the link that selects the thread for an action on several. Name it after the thread. */
	selection?: ReactNode;
};

// HTML has no way to step through links, so arrow keys need a handler. Each thread stays a tab stop.
const moveFocus = (event: KeyboardEvent<HTMLAnchorElement>) => {
	const thread = event.currentTarget;
	const threads = [...(thread.closest(".baui-inbox")?.querySelectorAll<HTMLElement>(".baui-thread") ?? [])];
	const next = threads[rove(event, { ArrowDown: 1, ArrowUp: -1 }, threads.length, threads.indexOf(thread)) ?? -1];
	if (next !== undefined) {
		event.preventDefault();
		next.focus();
	}
};

// The number of unread messages, else a dot for a thread that is only marked as unread.
const unread = (count: ReactNode, countLabel: string | undefined, unreadLabel: string | undefined) => {
	if (filled(count) && count !== 0) {
		return (
			<Badge className="baui-thread-count" variant="count">
				<span aria-hidden={filled(countLabel) || undefined}>{count}</span>
				<span className="baui-sr">{countLabel}</span>
			</Badge>
		);
	}
	return (
		filled(unreadLabel) && (
			<span className="baui-thread-unread">
				<span className="baui-sr">{unreadLabel}</span>
			</span>
		)
	);
};

/**
 * One conversation in an Inbox. Use children for the preview and aria-current for the open one.
 *
 * @use One conversation in an Inbox.
 * @instead ListItem for any other kind of row.
 * @avoid A subject that repeats the name. Say in two to four words what it is about.
 */
const InboxThread = ({
	avatar,
	children,
	className,
	count,
	countLabel,
	href,
	meta,
	onKeyDown,
	selection,
	sender,
	status,
	unreadLabel,
	...props
}: ThreadProps) => {
	const marker = unread(count, countLabel, unreadLabel);
	const hasPreview = filled(children);
	return (
		<li className="baui-inbox-item">
			{selection}
			<a
				className={classes("baui-thread", className)}
				href={href}
				onKeyDown={chain(moveFocus, onKeyDown)}
				{...props}
			>
				{filled(avatar) && <span className="baui-thread-avatar">{avatar}</span>}
				<span className="baui-thread-content">
					<span className="baui-thread-heading">
						<bdi>{sender}</bdi> {filled(meta) && <small>{meta}</small>}
					</span>{" "}
					{hasPreview && (
						<span className="baui-thread-summary">
							<span className="baui-thread-preview" dir="auto">
								{children}
							</span>{" "}
							{marker}
						</span>
					)}{" "}
					{filled(status) && <span className="baui-thread-status">{status}</span>}
				</span>{" "}
				{!hasPreview && marker}
			</a>
		</li>
	);
};

export default InboxThread;
