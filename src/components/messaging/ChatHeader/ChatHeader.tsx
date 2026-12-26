import type { ComponentPropsWithRef, ReactNode } from "react";

import Heading from "@/components/foundations/Heading";
import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type ChatHeaderProps = ComponentPropsWithRef<"header"> & {
	/** Name of the person or group the conversation is with, as its heading. */
	name: ReactNode;
	/** Id of the name, so the Chat can point to it with aria-labelledby. */
	nameId?: string;
	/** Heading level of the name. Use 2 under the page title. */
	level?: 2 | 3 | 4;
	/** Way back to the list on a phone, such as an InboxStepLink, before the portrait. */
	back?: ReactNode;
	/** Portrait before the name. Use alt="" because the name is visible. */
	avatar?: ReactNode;
	/** One line under the name, such as who they are or the order they ask about. */
	subtitle?: ReactNode;
};

/**
 * Top of a Chat: who the conversation is with. Pass a Badge with the channel or a few actions as children.
 *
 * @use Who the conversation is with, at the top of a Chat.
 * @instead PanelHeader for the title of any other section.
 * @avoid More than two controls in it. Put the others into a Menu.
 */
const ChatHeader = ({
	avatar,
	back,
	children,
	className,
	level = 2,
	name,
	nameId,
	subtitle,
	...props
}: ChatHeaderProps) => (
	<header {...props} className={classes("baui-chat-header", className)}>
		{back}
		{avatar}
		<div className="baui-chat-header-body">
			<div className="baui-chat-header-text">
				<Heading id={nameId} level={level}>
					{name}
				</Heading>
				{filled(subtitle) && <p>{subtitle}</p>}
			</div>
			{filled(children) && <div className="baui-chat-header-end">{children}</div>}
		</div>
	</header>
);

export default ChatHeader;
