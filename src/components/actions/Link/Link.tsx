import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { Action } from "@/types/actions";

/** Navigation or download. Pass a button variant for a prominent destination. */
const Link = ({
	children,
	className,
	variant,
	...props
}: ComponentPropsWithRef<"a"> & Action & { href: string }): ReactElement => (
	<a
		{...props}
		className={classes(variant === undefined ? "baui-link" : "baui-action", className)}
		data-variant={variant}
	>
		{children}
	</a>
);

export default Link;
