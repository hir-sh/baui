import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type SkeletonProps = ComponentPropsWithRef<"span"> & {
	/** Match a line of text, a portrait or a panel. Override dimensions with style. */
	shape?: "text" | "avatar" | "panel";
};

/**
 * Decorative placeholder. Announce loading once on the containing region.
 *
 * @use The place of content that will be there in a moment.
 * @instead Spinner when nobody knows what will appear.
 * @instead EmptyState when there is nothing.
 * @tip Put it in the same parts as the content, such as a ListItem with an avatar as its media and a line of text.
 * @avoid A line of text straight in a Cluster. It has no width there.
 * @avoid Showing it after a press. Change the page at once, or set `loading` on the Button.
 */
const Skeleton = ({ className, shape, ...props }: SkeletonProps) => (
	<span aria-hidden="true" className={classes("baui-skeleton", className)} data-shape={shape} {...props} />
);

export default Skeleton;
