import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Events in time order, such as an order's history or an audit log. Add TimelineItem children.
 * Name it with aria-label or a heading. For newest first, add reversed so the order stays correct.
 */
const Timeline = ({ className, ...props }: ComponentPropsWithRef<"ol">): ReactElement => (
	<ol {...props} className={classes("baui-timeline", className)} />
);

export default Timeline;
