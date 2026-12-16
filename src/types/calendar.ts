import type { ReactNode } from "react";

/** Named tone from the theme. Each stays readable in both themes and in forced colors. */
type CalendarTone =
	"blue" | "sky" | "mint" | "green" | "lime" | "yellow" | "amber" | "peach" | "pink" | "red" | "lavender";

export interface CalendarCategory {
	/** Stable key that events reference in their category field. */
	id: string;
	/** Visible legend text, also part of each event's accessible name. */
	label: string;
	/** Fill that marks the category's events. The label and icon carry the same meaning. */
	tone: CalendarTone;
	/** Decorative line icon at 16 px, shown in the legend and lists. */
	icon?: ReactNode;
}

export interface CalendarEvent {
	/** Unique key for the event. */
	id: string;
	/** Visible name. Long titles are shortened in the grid and shown in full in lists. */
	title: string;
	/** Wall-clock ISO date (2026-12-24) or date-time (2026-12-12T11:30). Convert offsets and Z times first. */
	start: string;
	/** Exclusive end in the same format. An all-day event on one day ends on the next date or repeats its start. */
	end: string;
	/** Fill the whole day. Defaults to true when start has no time. */
	allDay?: boolean;
	/** id of one of the calendar's categories. Unknown ids show without tone or icon and cannot be hidden. */
	category: string;
}

/** Period the calendar shows: a month grid, or one day as a timeline under a week strip. */
export type CalendarView = "month" | "day";

export interface EventCalendarLabels {
	/** Name of the button that shows the previous period, such as "Previous month". */
	previous: string;
	/** Name of the button that shows the next period, such as "Next month". */
	next: string;
	/** Visible text of the button that returns to the current date. */
	today: string;
	/** Legend of the category filter, such as "Show categories". */
	categories: string;
	/** Time text for events that fill the whole day. */
	allDay: string;
	/** Shown in a day list without events. */
	noEvents: string;
	/** Visible text of the overflow control in a full day, such as "+2 more". Format and pluralize the count. */
	more: (count: number) => string;
	/** Count added to each day's accessible name, such as "3 events". Format and pluralize the count. */
	events: (count: number) => string;
	/** Text of the day list button that calls onSlotSelect. Required to show that button. */
	newEvent?: string | undefined;
	/** View switch name and options, such as "View", "Month" and "Day", and the day view's step buttons. Required to show the switch. */
	views?: { name: string; month: string; day: string; previousDay: string; nextDay: string } | undefined;
	/** Text of the current-time line in the day view, such as "Now, 20:50". Defaults to the time alone. */
	now?: ((time: string) => string) | undefined;
}

export interface CalendarSlot {
	/** First day or wall-clock time of the selected slot. */
	start: string;
	/** Exclusive end in the same format. */
	end: string;
	/** True when the slot is a whole day. */
	allDay: boolean;
}

/** Props to spread on a custom event link or button. The children carry its accessible name. */
interface EventSlotProps {
	children: ReactNode;
	tabIndex?: number;
}

export interface EventActions {
	/** Link target for an event. Events render as links when it returns a value. */
	eventHref?: ((event: CalendarEvent) => string | undefined) | undefined;
	/** Called when someone activates an event without a link. Events then render as buttons. */
	onEventSelect?: ((event: CalendarEvent) => void) | undefined;
	/** Render a custom link or button, such as a router link, and spread props on it. */
	renderEvent?: ((event: CalendarEvent, props: EventSlotProps) => ReactNode) | undefined;
}
