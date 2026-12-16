import type { ReactNode } from "react";

import Button from "@/components/actions/Button";
import Text from "@/components/foundations/Text";
import { wallClock } from "@/shared/calendarDates";
import type { Placed } from "@/shared/calendarEvents";
import type { CalendarEvent, EventCalendarLabels } from "@/types/calendar";

interface DayTimelineProps {
	/** Selected ISO day. */
	day: string;
	/** The day's events in display order: all-day events first, then by start. */
	entries: readonly Placed<CalendarEvent>[];
	/** Renders one event as a card. */
	item: (entry: Placed<CalendarEvent>) => ReactNode;
	lang: string;
	labels: Pick<EventCalendarLabels, "allDay" | "newEvent" | "noEvents" | "now">;
	/** Current wall-clock time when the day is today. Draws the current-time line. */
	now?: string | undefined;
	/** Creates an event on the day. The button appears only with labels.newEvent. */
	onCreate?: (() => void) | undefined;
}

interface Slot {
	key: number;
	label: string;
	entries: Placed<CalendarEvent>[];
}

// Events that start at the same moment share one time label. Events from an earlier day start at midnight.
const slots = ({ day, entries, labels, lang }: Pick<DayTimelineProps, "day" | "entries" | "labels" | "lang">) => {
	const first = wallClock(day);
	const time = new Intl.DateTimeFormat(lang, { timeZone: "UTC", hour: "2-digit", minute: "2-digit" });
	const list: Slot[] = [];
	for (const entry of entries) {
		const key = entry.allDay ? Number.NEGATIVE_INFINITY : Math.max(entry.start, first);
		const last = list.at(-1);
		if (last?.key === key) {
			last.entries.push(entry);
		} else {
			list.push({ key, label: entry.allDay ? labels.allDay : time.format(key), entries: [entry] });
		}
	}
	return { list, time };
};

// The current-time line goes before the first slot that starts later, or last.
const withNow = (rows: ReactNode[], list: Slot[], now: string, text: (at: number) => string) => {
	const at = wallClock(now);
	const index = list.findIndex((slot) => slot.key > at);
	const line = (
		<li key="now" className="baui-day-now">
			<time dateTime={now}>{text(at)}</time>
		</li>
	);
	return index < 0 ? [...rows, line] : [...rows.slice(0, index), line, ...rows.slice(index)];
};

/** One day as a timeline: time labels beside event cards, with a line at the current time. */
const DayTimeline = ({ item, now, onCreate, ...props }: DayTimelineProps) => {
	const { list, time } = slots(props);
	const rows = list.map((slot) => (
		<li key={slot.key}>
			<span aria-hidden="true">{slot.label}</span>
			<ul>{slot.entries.map(item)}</ul>
		</li>
	));
	const text = (at: number) => {
		const clock = time.format(at);
		return props.labels.now?.(clock) ?? clock;
	};
	const all = now === undefined ? rows : withNow(rows, list, now, text);
	return (
		<div className="baui-day-timeline">
			{list.length === 0 && <Text tone="muted">{props.labels.noEvents}</Text>}
			{all.length > 0 && <ol>{all}</ol>}
			{props.labels.newEvent !== undefined && onCreate && (
				<Button variant="secondary" onClick={onCreate}>
					{props.labels.newEvent}
				</Button>
			)}
		</div>
	);
};

export default DayTimeline;
