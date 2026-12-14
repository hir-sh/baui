import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Center the header and page content inside the same responsive gutters. */
const Shell = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-shell", className)} />
);

export default Shell;
