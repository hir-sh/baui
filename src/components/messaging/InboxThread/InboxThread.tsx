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
		<a className={classes("aui-thread", className)} {...props}>
			{avatar}
			<span className="aui-thread-content">
				<span className="aui-thread-heading">
					<bdi>{sender}</bdi> <small>{meta}</small>
				</span>{" "}
				<span className="aui-thread-preview" dir="auto">
					{children}
				</span>
			</span>{" "}
			{Boolean(unreadLabel) && (
				<span className="aui-thread-unread">
					<span className="aui-sr">{unreadLabel}</span>
				</span>
			)}
		</a>
	</li>
);

export default InboxThread;
