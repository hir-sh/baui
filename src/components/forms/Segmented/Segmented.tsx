import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Name the fieldset with aria-label or aria-labelledby and add Radio children with a shared name. */
const Segmented = ({ className, ...props }: ComponentPropsWithRef<"fieldset">): ReactElement => (
	<fieldset {...props} className={classes("baui-segmented", className)} />
);

export default Segmented;
