import { type ComponentPropsWithRef, type ReactNode } from "react";

import { classes } from "@/shared/classes";

type ThreadProps = ComponentPropsWithRef<"a"> & {
	href: string;
	sender: ReactNode;
	avatar?: ReactNode;
	meta?: ReactNode;
	unreadLabel?: string;
};

/** Use children for the preview and aria-current for the open conversation. */
const InboxThread = ({ avatar, children, className, meta, sender, unreadLabel, ...props }: ThreadProps) => (
	<li>
		<a className={classes("baui-thread", className)} {...props}>
			{avatar}
			<span className="baui-thread-content">
				<span className="baui-thread-heading">
					<bdi>{sender}</bdi> <small>{meta}</small>
				</span>{" "}
				<span className="baui-thread-preview" dir="auto">
					{children}
				</span>
			</span>{" "}
			{Boolean(unreadLabel) && (
				<span className="baui-thread-unread">
					<span className="baui-sr">{unreadLabel}</span>
				</span>
			)}
		</a>
	</li>
);

export default InboxThread;
