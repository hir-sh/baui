import type { ComponentPropsWithRef, CSSProperties, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type LayoutProps = ComponentPropsWithRef<"div"> & {
	/** The list, such as a Stack with a heading and an Inbox. It stands on the page without a box. */
	list: ReactNode;
	/** More about the person, such as a Panel with their orders. */
	details?: ReactNode;
	/** The part a phone shows while the address names none. Set it to "chat" on a page that opens one conversation. */
	step?: "chat" | "details" | "list";
	/** Height of the conversation, and of the list beside it, such as "calc(100dvh - 9rem)" below a page header. Defaults to the window without the page's gaps and a Shell's dock. */
	height?: string;
};

const part = (name: LayoutProps["step"], open: LayoutProps["step"], content: ReactNode) =>
	filled(content) && (
		<div className="baui-inbox-part" data-open={name === open || undefined} data-part={name}>
			{content}
		</div>
	);

/**
 * An Inbox, the open Chat as children and details about the person, side by side where they fit. A phone shows one
 * of them at a time, a tablet the list with the conversation or the details. Give each part an id, link the threads
 * to the conversation and lead back with an InboxStepLink. This works without scripts and with the browser's back
 * button.
 *
 * @use A page to work through messages: the list, the open conversation and who it is with.
 * @instead SplitLayout for orders, customers and other records.
 * @instead Chat for a single conversation.
 * @tip Collapse the Sidebar to its icons on this page.
 * @avoid A wide Sidebar beside it. Three columns of names leave no room for the conversation.
 */
const InboxLayout = ({ children, className, details, height, list, step = "list", style, ...props }: LayoutProps) => {
	const size: (CSSProperties & Record<"--baui-inbox-height", string>) | undefined =
		height === undefined ? undefined : { ...style, "--baui-inbox-height": height };
	return (
		<div {...props} className={classes("baui-inbox-layout", className)} style={size ?? style}>
			<div className="baui-inbox-parts">
				{part("list", step, list)}
				{part("chat", step, children)}
				{part("details", step, details)}
			</div>
		</div>
	);
};

export default InboxLayout;
