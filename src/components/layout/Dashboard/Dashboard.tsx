import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Pair a wide primary panel with a supporting panel. MetricGrid spans both columns. */
const Dashboard = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-dashboard", className)} />
);

export default Dashboard;
