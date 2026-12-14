import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Place a Heading first, followed by a link or Cluster of actions. */
const PanelHeader = ({ className, ...props }: ComponentPropsWithRef<"header">): ReactElement => (
	<header {...props} className={classes("baui-panel-header", className)} />
);

export default PanelHeader;
