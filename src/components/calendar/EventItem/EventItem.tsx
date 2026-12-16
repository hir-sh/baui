import type { ReactNode } from "react";

import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import type { CalendarCategory, CalendarEvent, EventActions } from "@/types/calendar";

type EventItemProps = EventActions & {
	event: CalendarEvent;
	category: CalendarCategory | undefined;
	/** Full accessible name with the title, category and time. */
	label: string;
	/** Visible time in a list row. Chips show only the title. */
	time?: string | undefined;
	tabIndex?: number | undefined;
};

const wrap = ({ event, eventHref, onEventSelect, renderEvent, tabIndex }: EventItemProps) => {
	const props = tabIndex === undefined ? {} : { tabIndex };
	const href = eventHref?.(event);
	if (renderEvent) {
		return (children: ReactNode) => renderEvent(event, { ...props, children });
	}
	if (href !== undefined) {
		return (children: ReactNode) => (
			<a {...props} href={href}>
				{children}
			</a>
		);
	}
	if (onEventSelect) {
		return (children: ReactNode) => (
			<button
				{...props}
				type="button"
				onClick={() => {
					onEventSelect(event);
				}}
			>
				{children}
			</button>
		);
	}
	return (children: ReactNode) => <span>{children}</span>;
};

const row = ({ category, event, time }: EventItemProps) => (
	<>
		<span className="baui-event-mark">{category?.icon}</span>
		<span className="baui-event-text">
			<span dir="auto">{event.title}</span>
			<span>
				<span>{time}</span>
				{category && <span>{category.label}</span>}
			</span>
		</span>
	</>
);

/** One event as a chip in the grid or a row in a list, as a link, button or plain text. */
const EventItem = (props: EventItemProps) => (
	<li
		className="baui-event"
		data-tone={props.category?.tone}
		data-variant={props.time === undefined ? "chip" : "row"}
	>
		{wrap(props)(
			<>
				<span aria-hidden="true">
					{props.time === undefined ? <span dir="auto">{props.event.title}</span> : row(props)}
				</span>
				<VisuallyHidden>{props.label}</VisuallyHidden>
			</>,
		)}
	</li>
);

export default EventItem;
