import { type ComponentPropsWithRef, type ReactElement, useId } from "react";

import NewTabMark from "@/components/actions/NewTabMark";
import Tip from "@/components/feedback/Tip";
import { classes } from "@/shared/classes";
import { describe, filled } from "@/shared/content";
import type { Action, NewTab, Tipped } from "@/types/actions";

type LinkProps = ComponentPropsWithRef<"a"> &
	Action &
	NewTab &
	Tipped & {
		/** Where the link goes. A link always has a destination; use Button for actions. */
		href: string;
	};

/**
 * Navigation or download. Pass a button variant for a prominent destination.
 *
 * @use Going somewhere else, such as another page, a section or a file.
 * @instead Button when something happens on this page.
 * @tip Say where it leads: "All orders", not "Click here". Use `variant="primary"` for the one step a landing page is
 * about, and `quiet` in panel headers.
 * @avoid Running an action with it, such as deleting. People open links in new tabs.
 */
const Link = ({ children, className, newTabLabel = "", tip, variant, ...props }: LinkProps): ReactElement => {
	const tipId = useId();
	return (
		<>
			{filled(tip) && <Tip id={tipId}>{tip}</Tip>}
			<a
				{...(newTabLabel === "" ? {} : { target: "_blank" })}
				{...props}
				aria-describedby={describe(props, tip, tipId)}
				className={classes(variant === undefined ? "baui-link" : "baui-action", className)}
				data-variant={variant}
			>
				{children}
				<NewTabMark label={newTabLabel} />
			</a>
		</>
	);
};

export default Link;
