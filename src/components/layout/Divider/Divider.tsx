import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Separate topics inside a Panel or Stack. Set aria-orientation="vertical" between items in a row. */
const Divider = ({ className, ...props }: ComponentPropsWithRef<"hr">): ReactElement => (
	<hr {...props} className={classes("baui-divider", className)} />
);

export default Divider;
