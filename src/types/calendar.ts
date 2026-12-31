import type { ReactNode } from "react";

/** Named tone from the theme. Each stays readable in both themes and in forced colors. */
type CalendarTone =
	"blue" | "sky" | "mint" | "green" | "lime" | "yellow" | "amber" | "peach" | "pink" | "red" | "lavender";

/** A kind of event with its color, such as deliveries, or the appointments of one person. */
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

/** One entry of an EventCalendar or a WeekStrip. */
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
	/** What an event still waits for, such as "Needs your OK". It gets a dashed edge, and its accessible name says the words. They also stand beside its time, except in the chips of a month, and in a week on short events and events of the whole day. */
	waiting?: string | undefined;
	/** Why an event does not take place, such as "Skipped" or "Canceled". Its title is struck through and it loses its fill, and the words stand where those of `waiting` would. */
	canceled?: string | undefined;
}

/** Period the calendar shows: a month grid, a week by the hour, or one day as a timeline under a week strip. */
export type CalendarView = "month" | "week" | "day";

interface CalendarViewLabels {
	/** Name of the view switch, such as "View". */
	name: string;
	month: string;
	/** Offers the week view. Set previousWeek and nextWeek with it. */
	week?: string | undefined;
	day: string;
	/** Names of the step buttons in the week view, such as "Previous week". */
	previousWeek?: string | undefined;
	nextWeek?: string | undefined;
	/** Names of the step buttons in the day view, such as "Previous day". */
	previousDay: string;
	nextDay: string;
}

/** The words of an EventCalendar. All of them are yours to translate. */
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
	/** Text of the button that calls onSlotSelect. Required to show that button and to press free hours in the week view. */
	newEvent?: string | undefined;
	/** View switch name and options, such as "View", "Month", "Week" and "Day", and the step buttons of the week and the day view. Required to show the switch. */
	views?: CalendarViewLabels | undefined;
	/** Text of the current-time line in the day and the week view, such as "Now, 20:50". Defaults to the time alone. */
	now?: ((time: string) => string) | undefined;
}

/** The free time that somebody chose for a new event. */
export interface CalendarSlot {
	/** First day or wall-clock time of the selected slot. */
	start: string;
	/** Exclusive end in the same format. */
	end: string;
	/** True when the slot is a whole day. In the week view a click on an hour gives that hour instead. */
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
