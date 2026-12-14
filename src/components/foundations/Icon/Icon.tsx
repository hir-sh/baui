import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Decorative line art. Pass SVG children and put the accessible name on the enclosing control. */
const Icon = ({ className, ...props }: ComponentPropsWithRef<"svg">): ReactElement => (
	<svg aria-hidden="true" viewBox="0 0 24 24" {...props} className={classes("baui-icon", className)} />
);

export default Icon;
