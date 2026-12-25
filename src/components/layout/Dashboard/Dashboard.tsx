import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Pair a wide primary panel with a supporting panel. MetricGrid spans both columns.
 *
 * @use One wide panel beside a narrow one, such as a chart with a list.
 * @instead Bento for tiles of several sizes.
 * @instead Grid for columns of the same width.
 * @instead SplitLayout for a list that opens items.
 */
const Dashboard = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-dashboard", className)} />
);

export default Dashboard;
