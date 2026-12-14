import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Portrait. Use alt="" when an adjacent name identifies the person. */
const Avatar = ({ alt, className, ...props }: ComponentPropsWithRef<"img"> & { alt: string }): ReactElement => (
	<img {...props} alt={alt} className={classes("baui-avatar", className)} />
);

export default Avatar;
