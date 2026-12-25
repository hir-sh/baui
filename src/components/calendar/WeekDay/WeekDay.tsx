import type { CSSProperties, ReactNode } from "react";

import Heading from "@/components/foundations/Heading";
import Icon from "@/components/foundations/Icon";
import Text from "@/components/foundations/Text";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { addDays, isoMinute, wallClock } from "@/shared/calendar/dates";
import { joinLabel, type Placed } from "@/shared/calendar/events";
import { hourLength, type Spot } from "@/shared/calendar/lanes";
import type { CalendarEvent, CalendarSlot, EventCalendarLabels } from "@/types/calendar";

type Style = CSSProperties & Partial<Record<`--baui-week-${"from" | "lane" | "length" | "span"}`, number>>;

interface WeekDayProps {
	/** ISO date. */
	day: string;
	/** Hours of the current time since midnight, on the current day only. */
	hour: number | undefined;
	/** Every hour that shows. */
	hours: readonly number[];
	/** Events of the whole day, or longer. */
	whole: readonly Placed<CalendarEvent>[];
	/** The other events, each with its place in the column. */
	spots: readonly Spot<CalendarEvent>[];
	format: Record<"date" | "full" | "time" | "weekday", Intl.DateTimeFormat>;
	/** Renders one event as a card. The style places it among the hours. */
	item: (entry: Placed<CalendarEvent>, style?: CSSProperties) => ReactNode;
	labels: Pick<EventCalendarLabels, "allDay" | "events" | "newEvent" | "noEvents" | "now">;
	lang: string;
	/** Heading level of the day. */
	level: 2 | 3 | 4;
	/** Current wall-clock time. */
	now: string;
	/** Opens the day from its pressed button. Without it the date is plain text. */
	onOpen?: ((day: string, button: HTMLElement) => void) | undefined;
	/** Creates an event in a free hour, or on the whole day from the keyboard. Needs labels.newEvent. */
	onSlotSelect?: ((slot: CalendarSlot) => void) | undefined;
}

const dateOf = ({ day, format, hour, labels, lang, level, onOpen, spots, whole }: WeekDayProps) => {
	const time = wallClock(day);
	const native = { "aria-current": hour === undefined ? undefined : "date", className: "baui-week-date" } as const;
	const text = (
		<>
			<span aria-hidden="true">
				<span>{format.weekday.format(time)}</span>
				<span className="baui-day-number">{format.date.format(time)}</span>
			</span>
			<VisuallyHidden>
				{joinLabel(lang, [format.full.format(time), labels.events(whole.length + spots.length)])}
			</VisuallyHidden>
		</>
	);
	return (
		<Heading level={level}>
			{onOpen ? (
				<button
					{...native}
					type="button"
					onClick={({ currentTarget }) => {
						onOpen(day, currentTarget);
					}}
				>
					{text}
				</button>
			) : (
				<span {...native}>{text}</span>
			)}
		</Heading>
	);
};

// In the list the current time stands before the first event that starts later, or last.
const timed = ({ format, hour, hours, item, labels, now, spots }: WeekDayProps) => {
	const rows = spots.map(({ entry, from, lane, lanes, span, to }) => {
		const style: Style = {
			"--baui-week-from": from,
			"--baui-week-length": to - from,
			"--baui-week-lane": lane / lanes,
			"--baui-week-span": span / lanes,
		};
		return item(entry, style);
	});
	if (hour !== undefined) {
		const time = format.time.format(wallClock(now));
		const style: Style = { "--baui-week-from": hour };
		const outside = !hours.includes(Math.floor(hour)) || undefined;
		const line = (
			<li key="now" className="baui-day-now" data-outside={outside} style={style}>
				<time dateTime={now}>{labels.now?.(time) ?? time}</time>
			</li>
		);
		return rows.toSpliced(spots.filter(({ from }) => from <= hour).length, 0, line);
	}
	return rows;
};

// One button covers the free room of a day, so the keyboard stops there once. Its boxes tell which hour was pressed.
const freeHours = ({ day, format, hours, labels, lang, onSlotSelect }: WeekDayProps) => {
	if (labels.newEvent === undefined || !onSlotSelect) {
		return undefined;
	}
	const clock = (from: number) => isoMinute(wallClock(day) + from * hourLength);
	return (
		<button
			className="baui-week-free"
			type="button"
			onClick={({ currentTarget, target }) => {
				const hour = hours[[...currentTarget.children].findIndex((box) => box === target)];
				onSlotSelect(
					hour === undefined
						? { start: day, end: addDays(day, 1), allDay: true }
						: { start: clock(hour), end: clock(hour + 1), allDay: false },
				);
			}}
		>
			{hours.map((hour) => (
				<span key={hour} />
			))}
			<Icon>
				<path d="M12 5v14M5 12h14" />
			</Icon>
			<VisuallyHidden>{joinLabel(lang, [labels.newEvent, format.full.format(wallClock(day))])}</VisuallyHidden>
		</button>
	);
};

/** One day of a week: its date, its events and its free hours. */
const WeekDay = (props: WeekDayProps) => {
	const { item, labels, spots, whole } = props;
	const rows = timed(props);
	return (
		<li className="baui-week-column">
			{dateOf(props)}
			{whole.length > 0 && <ul aria-label={labels.allDay}>{whole.map((entry) => item(entry))}</ul>}
			{rows.length > 0 && <ul data-hours>{rows}</ul>}
			{whole.length + spots.length === 0 && <Text tone="muted">{labels.noEvents}</Text>}
			{freeHours(props)}
		</li>
	);
};

export default WeekDay;
