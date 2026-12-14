import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Supplemental text for assistive technology. Keep interactive content outside. */
const VisuallyHidden = ({ className, ...props }: ComponentPropsWithRef<"span">): ReactElement => (
	<span {...props} className={classes("aui-sr", className)} />
);

export default VisuallyHidden;
