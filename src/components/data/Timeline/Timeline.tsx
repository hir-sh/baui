import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Events in time order, such as an order's history or an audit log. Add TimelineItem children. Name it with
 * aria-label or a heading. For newest first, add reversed so the order stays correct.
 *
 * @use What happened, in order, such as the way of a parcel.
 * @instead Stepper for steps still to do.
 * @instead List when the time does not matter.
 * @instead EventCalendar to plan ahead.
 * @avoid Every small change. Show what explains where things stand.
 */
const Timeline = ({ className, ...props }: ComponentPropsWithRef<"ol">): ReactElement => (
	<ol {...props} className={classes("baui-timeline", className)} />
);

export default Timeline;
