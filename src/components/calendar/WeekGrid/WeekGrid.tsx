import type { ComponentProps, CSSProperties } from "react";

import WeekDay from "@/components/calendar/WeekDay";
import { addDays, dateFormat, startOfWeek, timeFormat, wallClock } from "@/shared/calendar/dates";
import { eventsOn, type Placed } from "@/shared/calendar/events";
import { hourLength, hoursOf, lanesOf, wholeDay } from "@/shared/calendar/lanes";
import type { CalendarEvent, EventCalendarLabels } from "@/types/calendar";

type Style = CSSProperties & Partial<Record<`--baui-week-${"count" | "first"}`, number | undefined>>;

type WeekGridProps = Pick<
	ComponentProps<typeof WeekDay>,
	"item" | "lang" | "level" | "now" | "onOpen" | "onSlotSelect"
> & {
	/** Any ISO day of the week. */
	date: string;
	/** Events in display order. */
	entries: readonly Placed<CalendarEvent>[];
	/** First and last hour that always show, such as 8 and 18. */
	hours: readonly [number, number];
	labelledBy: string;
	labels: EventCalendarLabels;
	weekStartsOn: number;
};

const formats = (lang: string) => ({
	full: dateFormat(lang, { dateStyle: "full" }),
	weekday: dateFormat(lang, { weekday: "short" }),
	date: dateFormat(lang, { day: "numeric" }),
	time: timeFormat(lang),
});

const weekOf = ({ date, entries, now, weekStartsOn }: WeekGridProps) => {
	const first = startOfWeek(date, weekStartsOn);
	return Array.from({ length: 7 }, (_, index) => {
		const day = addDays(first, index);
		const events = eventsOn(entries, day);
		const hour = (wallClock(now) - wallClock(day)) / hourLength;
		return {
			day,
			whole: events.filter(wholeDay),
			spots: lanesOf(
				events.filter((entry) => !wholeDay(entry)),
				day,
			),
			hour: hour >= 0 && hour < 24 ? hour : undefined,
		};
	});
};

/** The seven days of a week: columns by the hour when there is room, and a list of days when there is not. */
const WeekGrid = (props: WeekGridProps) => {
	const { hours: usual, item, labelledBy, labels, lang, level, now, onOpen, onSlotSelect } = props;
	const format = formats(lang);
	const week = weekOf(props);
	const hours = hoursOf(
		week.flatMap(({ spots }) => spots),
		usual,
		week.find(({ hour }) => hour !== undefined)?.hour,
	);
	const shared = { format, hours, item, labels, lang, level, now, onOpen, onSlotSelect };
	const size: Style = { "--baui-week-first": hours[0], "--baui-week-count": hours.length };
	return (
		<div className="baui-week-grid" style={size}>
			<div aria-hidden="true">
				{week.some(({ whole }) => whole.length > 0) && <span>{labels.allDay}</span>}
				<div>
					{hours.map((hour) => (
						<span key={hour}>{format.time.format(hour * hourLength)}</span>
					))}
				</div>
			</div>
			<ol aria-labelledby={labelledBy}>
				{week.map((at) => (
					<WeekDay key={at.day} {...shared} {...at} />
				))}
			</ol>
		</div>
	);
};

export default WeekGrid;
