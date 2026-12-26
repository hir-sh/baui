import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type ClusterProps = GroupProps & {
	/** Where the row places its items. between pushes the first and last items to the edges. */
	justify?: "start" | "center" | "end" | "between";
};

/**
 * Group actions in a row that wraps when space runs out.
 *
 * @use Things in one row that may wrap, such as buttons, badges, or a title with its action.
 * @instead Stack for things below each other.
 * @instead Grid for columns of the same width.
 * @instead ActionBar for the main action of a page.
 * @avoid Things that have to line up with the row below. Each row wraps on its own.
 */
const Cluster = ({ className, gap, justify, ...props }: ClusterProps): ReactElement => (
	<div {...props} className={classes("baui-cluster", className)} data-gap={gap} data-justify={justify} />
);

export default Cluster;
