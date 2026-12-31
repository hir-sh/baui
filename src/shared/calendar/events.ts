import { dateFormat, dayLength, isoDay, startOfDay, timeFormat, wallClock } from "./dates";

export interface Timed {
	start: string;
	end: string;
	allDay?: boolean;
}

export interface Placed<E extends Timed> {
	event: E;
	start: number;
	/** Exclusive end. Never before the start, so every event covers at least one moment. */
	end: number;
	allDay: boolean;
}

const place = <E extends Timed>(event: E): Placed<E> => {
	const allDay = event.allDay ?? event.start.length === 10;
	const time = wallClock(event.start);
	const start = allDay ? startOfDay(time) : time;
	const until = wallClock(event.end);
	const end = allDay ? startOfDay(until + dayLength - 1) : until;
	return { event, start, end: Math.max(end, start + (allDay ? dayLength : 1)), allDay };
};

/** All-day events first, then by start, with longer events before shorter ones. */
export const placeEvents = <E extends Timed>(events: readonly E[]) =>
	events.map(place).sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start || b.end - a.end);

/** Events that cover any part of the ISO day. */
export const eventsOn = <E extends Timed>(placed: readonly Placed<E>[], day: string) => {
	const start = wallClock(day);
	return placed.filter((item) => item.start < start + dayLength && item.end > start);
};

const fullDays = <E extends Timed>(item: Placed<E>) => [isoDay(item.start), isoDay(item.end - 1)] as const;

/** Visible time of an event: its time range, or the all-day text on a single day. */
export const eventTime = <E extends Timed>(item: Placed<E>, lang: string, allDay: string) => {
	const [first, last] = fullDays(item);
	if (item.allDay) {
		return first === last
			? allDay
			: dateFormat(lang, { month: "short", day: "numeric" }).formatRange(wallClock(first), wallClock(last));
	}
	const dates: Intl.DateTimeFormatOptions = first === last ? {} : { month: "short", day: "numeric" };
	const time = timeFormat(lang, dates);
	return item.end - item.start > 1 ? time.formatRange(item.start, item.end) : time.format(item.start);
};

/** The words for what became of an event. One that does not take place waits for nobody. */
export const stateOf = ({ canceled, waiting }: { canceled?: string | undefined; waiting?: string | undefined }) =>
	[canceled, waiting].find(Boolean);

/** Accessible name parts joined with the locale's list punctuation. */
export const joinLabel = (lang: string, parts: readonly string[]) =>
	new Intl.ListFormat(lang, { type: "unit", style: "short" }).format(parts.filter(Boolean));
