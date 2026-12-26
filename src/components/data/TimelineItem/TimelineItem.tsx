import type { ComponentPropsWithRef, ReactElement, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { filled } from "@/shared/content";

type TimelineItemProps = ComponentPropsWithRef<"li"> & {
	/** When the event happened, as people read it, such as "Dec 12, 09:14". */
	time: string;
	/** The same moment as a valid date string, such as 2026-12-12T09:14. Required by the time element. */
	dateTime: string;
	/** An Avatar or IconTile in place of the marker. Screen readers skip it, so the text says who it was. */
	media?: ReactNode;
	/** Colors the marker. Say the outcome in the text too. */
	tone?: "success" | "danger" | "warning" | "info";
};

/**
 * One event. Lead with what happened, then add details such as who did it.
 *
 * @use One event in a Timeline.
 */
const TimelineItem = ({
	children,
	className,
	dateTime,
	media,
	time,
	tone,
	...props
}: TimelineItemProps): ReactElement => (
	<li {...props} className={classes("baui-timeline-item", className)} data-tone={tone}>
		{filled(media) && (
			<span aria-hidden="true" className="baui-timeline-media">
				{media}
			</span>
		)}
		<div>{children}</div>
		<time dateTime={dateTime}>{time}</time>
	</li>
);

export default TimelineItem;
