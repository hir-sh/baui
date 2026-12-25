import type { ComponentPropsWithRef } from "react";

import Link from "@/components/actions/Link";
import { classes } from "@/shared/classes";

type StepLinkProps = ComponentPropsWithRef<"a"> & {
	/** Address of the part, such as "#conversations", or of the page that shows it. */
	href: string;
	/** The part of the InboxLayout this link opens. "list" and "chat" lead back and start with an arrow. */
	to: "chat" | "details" | "list";
};

/**
 * Link between the parts of an InboxLayout. It shows only while the part it opens is out of view. Write where it
 * leads as children, or name an icon alone with aria-label.
 *
 * @use The way between the list, the conversation and the details on a phone.
 */
const InboxStepLink = ({ children, className, to, ...props }: StepLinkProps) => {
	const shape = props["aria-label"] === undefined ? "" : " baui-icon-button";
	return (
		<Link {...props} className={classes(`baui-inbox-step${shape}`, className)} data-to={to} variant="quiet">
			{to !== "details" && <span aria-hidden="true" className="baui-chevron" />}
			{children}
		</Link>
	);
};

export default InboxStepLink;
