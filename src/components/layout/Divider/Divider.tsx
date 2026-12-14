import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Separate topics inside a Stack. Use gap alone for related items. */
const Divider = ({ className, ...props }: ComponentPropsWithRef<"hr">): ReactElement => (
	<hr {...props} className={classes("baui-divider", className)} />
);

export default Divider;
