import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type ClusterProps = GroupProps & {
	/** Where the row places its items. between pushes the first and last items to the edges. */
	justify?: "start" | "center" | "end" | "between";
};

/** Group actions in a row that wraps when space runs out. */
const Cluster = ({ className, gap, justify, ...props }: ClusterProps): ReactElement => (
	<div {...props} className={classes("baui-cluster", className)} data-gap={gap} data-justify={justify} />
);

export default Cluster;
