import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Decorative placeholder. Announce loading once on the containing region. */
const Skeleton = ({ className, ...props }: ComponentPropsWithRef<"span">) => (
	<span aria-hidden="true" className={classes("aui-skeleton", className)} {...props} />
);

export default Skeleton;
