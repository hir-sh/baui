import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Supplemental text for assistive technology. Keep interactive content outside.
 *
 * @use Words only a screen reader needs, such as the unit of a number.
 */
const VisuallyHidden = ({ className, ...props }: ComponentPropsWithRef<"span">): ReactElement => (
	<span {...props} className={classes("baui-sr", className)} />
);

export default VisuallyHidden;
