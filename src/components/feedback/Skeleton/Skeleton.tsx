import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type SkeletonProps = ComponentPropsWithRef<"span"> & {
	/** Match a line of text, a portrait or a panel. Override dimensions with style. */
	shape?: "text" | "avatar" | "panel";
};

/** Decorative placeholder. Announce loading once on the containing region. */
const Skeleton = ({ className, shape, ...props }: SkeletonProps) => (
	<span aria-hidden="true" className={classes("baui-skeleton", className)} data-shape={shape} {...props} />
);

export default Skeleton;
