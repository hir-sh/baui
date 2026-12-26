import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/**
 * Compose a heading, a short explanation and a next action inside the empty region.
 *
 * @use The place of a list or a panel that has nothing to show yet, or no results.
 * @instead Skeleton while the content still loads.
 * @instead Alert when loading failed.
 * @tip Say why it is empty and offer the next step, such as "Add a product" or "Clear filters".
 * @avoid A bare "No data". Say what will be here.
 */
const EmptyState = ({ className, ...props }: ComponentPropsWithRef<"div">) => (
	<div className={classes("baui-empty", className)} {...props} />
);

export default EmptyState;
