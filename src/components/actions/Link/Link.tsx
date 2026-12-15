import type { ComponentPropsWithRef, ReactElement } from "react";

import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { classes } from "@/shared/classes";
import type { Action } from "@/types/actions";

type LinkProps = ComponentPropsWithRef<"a"> &
	Action & {
		/** Where the link goes. A link always has a destination; use Button for actions. */
		href: string;
		/** Open the destination in a new tab. Announced after the text, e.g. "(opens in a new tab)". Adds an arrow. An explicit target wins. */
		newTabLabel?: string;
	};

/** Navigation or download. Pass a button variant for a prominent destination. */
const Link = ({ children, className, newTabLabel = "", variant, ...props }: LinkProps): ReactElement => (
	<a
		{...(newTabLabel === "" ? {} : { target: "_blank" })}
		{...props}
		className={classes(variant === undefined ? "baui-link" : "baui-action", className)}
		data-variant={variant}
	>
		{children}
		{newTabLabel !== "" && (
			<>
				{" "}
				<Icon className="baui-new-tab">
					<path d="M7 17 17 7M8 7h9v9" />
				</Icon>
				<VisuallyHidden>{newTabLabel}</VisuallyHidden>
			</>
		)}
	</a>
);

export default Link;
