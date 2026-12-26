import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type InboxProps = ComponentPropsWithRef<"ul"> & {
	/** Shown while the list has no other item, such as "No conversations match". Announce changing results in a Status. */
	empty?: ReactNode;
};

/**
 * List InboxThread links in reading order. Name the list with aria-labelledby and set aria-busy while threads load.
 * Up and Down, Home and End move focus between the threads, and Tab still reaches each one. It takes the width of
 * its container, not of its threads.
 *
 * @use The conversations to choose from, newest first.
 * @instead List for things that are not conversations.
 * @avoid A badge on every conversation. Mark only the ones that wait for an answer.
 */
const Inbox = ({ children, className, empty, ...props }: InboxProps) => (
	<ul className={classes("baui-inbox", className)} {...props}>
		{children}
		{filled(empty) && <li className="baui-inbox-empty">{empty}</li>}
	</ul>
);

export default Inbox;
