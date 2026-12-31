import type { CSSProperties, ReactNode } from "react";

import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { stateOf } from "@/shared/calendar/events";
import type { CalendarCategory, CalendarEvent, EventActions } from "@/types/calendar";

type EventItemProps = EventActions & {
	event: CalendarEvent;
	category: CalendarCategory | undefined;
	/** Full accessible name with the title, the category, the time and what became of the event. */
	label: string;
	/** Visible time in a list row. Chips show only the title. */
	time?: string | undefined;
	/** Show a tinted card with the icon, title and category, as in the day timeline. */
	card?: boolean | undefined;
	/** Where the item stands among the hours of a week. */
	style?: CSSProperties | undefined;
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

const row = ({ category, event, time }: EventItemProps, state: string | undefined) => (
	<>
		<span className="baui-event-mark">{category?.icon}</span>
		<span className="baui-event-text">
			<span dir="auto">{event.title}</span>
			{[time, category, state].some(Boolean) && (
				<span>
					{time !== undefined && <span>{time}</span>}
					{category && <span>{category.label}</span>}
					{state !== undefined && <strong>{state}</strong>}
				</span>
			)}
		</span>
	</>
);

const variantOf = ({ card, time }: EventItemProps) => {
	if (card === true) {
		return "card";
	}
	return time === undefined ? "chip" : "row";
};

/** One event as a chip in the grid, a row in a list or a card in a timeline, as a link, button or plain text. */
const EventItem = (props: EventItemProps) => {
	const variant = variantOf(props);
	const state = stateOf(props.event);
	const canceled = Boolean(props.event.canceled);
	return (
		<li
			className="baui-event"
			data-canceled={canceled || undefined}
			data-tone={props.category?.tone}
			data-variant={variant}
			data-waiting={(state !== undefined && !canceled) || undefined}
			style={props.style}
		>
			{wrap(props)(
				<>
					<span aria-hidden="true">
						{variant === "chip" ? <span dir="auto">{props.event.title}</span> : row(props, state)}
					</span>
					<VisuallyHidden>{props.label}</VisuallyHidden>
				</>,
			)}
		</li>
	);
};

export default EventItem;
