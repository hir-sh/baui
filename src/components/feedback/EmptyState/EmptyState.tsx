import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Compose a heading, a short explanation and a next action inside the empty region. */
const EmptyState = ({ className, ...props }: ComponentPropsWithRef<"div">) => (
	<div className={classes("baui-empty", className)} {...props} />
);

export default EmptyState;
