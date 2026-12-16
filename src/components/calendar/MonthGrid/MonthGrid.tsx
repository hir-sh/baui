import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef } from "react";

import DayEvents from "@/components/calendar/DayEvents";
import { addDays, monthWeeks, moveDay, weekdayNames } from "@/shared/calendarDates";
import { joinLabel } from "@/shared/calendarEvents";
import { shortcut } from "@/shared/rove";
import type { CalendarSlot, EventCalendarLabels } from "@/types/calendar";

interface MonthGridProps {
	/** Selected ISO date. The grid shows its month. */
	date: string;
	today: string;
	lang: string;
	weekStartsOn: number;
	labelledBy: string;
	labels: EventCalendarLabels;
	/** Rows of events per day, counting the overflow control. */
	max: number;
	/** Rendered EventItem elements of one day, as chips or as list rows. */
	events: (day: string, row: boolean) => ReactNode[];
	onDateChange: (date: string) => void;
	onSlotSelect?: ((slot: CalendarSlot) => void) | undefined;
	/** Heading level of each day list. */
	level?: 2 | 3 | 4 | undefined;
}

type DayProps = Omit<MonthGridProps, "date" | "labelledBy" | "weekStartsOn"> & {
	day: string;
	selected: boolean;
	outside: boolean;
	id: string;
	onKey: (day: string, event: KeyboardEvent<HTMLButtonElement>) => void;
};

const format = (lang: string, options: Intl.DateTimeFormatOptions) =>
	new Intl.DateTimeFormat(lang, { calendar: "gregory", timeZone: "UTC", ...options });

const monthDay = ({ day, events, id, labels, lang, max, ...props }: DayProps) => {
	const time = Date.parse(day);
	const chips = events(day, false);
	const shown = chips.length > max ? max - 1 : chips.length;
	const title = format(lang, { dateStyle: "full" }).format(time);
	const popover = `${id}-${day}`;
	return (
		<td key={day} data-outside={props.outside} data-selected={props.selected}>
			<button
				aria-current={day === props.today ? "date" : undefined}
				aria-label={joinLabel(lang, [title, labels.events(chips.length)])}
				className="baui-month-date"
				data-day={day}
				popoverTarget={popover}
				tabIndex={props.selected ? 0 : -1}
				type="button"
				onClick={() => {
					props.onDateChange(day);
				}}
				onKeyDown={(event) => {
					props.onKey(day, event);
				}}
			>
				<span>{format(lang, { day: "numeric" }).format(time)}</span>
			</button>
			{shown > 0 && <ul>{chips.slice(0, shown)}</ul>}
			{shown < chips.length && (
				<button className="baui-month-more" popoverTarget={popover} tabIndex={-1} type="button">
					{labels.more(chips.length - shown)}
				</button>
			)}
		</td>
	);
};

/** Full list of one day. It sits outside the scrolling grid and opens in the top layer. */
const dayList = ({
	day,
	events,
	id,
	labels,
	lang,
	level,
	onSlotSelect,
}: Omit<DayProps, "onKey" | "outside" | "selected">) => (
	<DayEvents
		key={day}
		createLabel={labels.newEvent}
		empty={labels.noEvents}
		id={`${id}-${day}`}
		level={level}
		title={format(lang, { dateStyle: "full" }).format(Date.parse(day))}
		onCreate={
			onSlotSelect &&
			(() => {
				onSlotSelect({ start: day, end: addDays(day, 1), allDay: true });
			})
		}
	>
		{events(day, true)}
	</DayEvents>
);

const weekdays = (lang: string, weekStartsOn: number) => (
	<thead>
		<tr>
			{weekdayNames(lang, weekStartsOn).map(({ long, narrow, short }) => (
				<th key={long} aria-label={long} scope="col">
					{short !== undefined && <span>{short}</span>}
					<span>{narrow}</span>
				</th>
			))}
		</tr>
	</thead>
);

/** Month of day cells with keyboard movement, event chips and a full list per day. */
const MonthGrid = ({ date, labelledBy, weekStartsOn, ...props }: MonthGridProps) => {
	const id = useId();
	const gridRef = useRef<HTMLTableElement>(null);
	const weeks = monthWeeks(date, weekStartsOn);
	useEffect(() => {
		// Focus follows a keyboard move once the caller selects the requested day, unless focus has moved on.
		const grid = gridRef.current;
		if (grid?.getAttribute("data-pending") === date) {
			const { activeElement, body } = grid.ownerDocument;
			if (activeElement === body || grid.contains(activeElement)) {
				grid.querySelector<HTMLButtonElement>(`[data-day="${date}"]`)?.focus();
			}
		}
		grid?.removeAttribute("data-pending");
	}, [date]);
	const onKey = (day: string, event: KeyboardEvent<HTMLButtonElement>) => {
		const rtl = event.currentTarget.matches(":dir(rtl)");
		const next = shortcut(event)
			? undefined
			: moveDay(day, event.key, { rtl, shift: event.shiftKey, weekStartsOn });
		if (next !== undefined) {
			event.preventDefault();
			event.currentTarget.closest("table")?.setAttribute("data-pending", next);
			props.onDateChange(next);
		}
	};
	return (
		<>
			<div className="baui-month-scroll">
				<table ref={gridRef} aria-labelledby={labelledBy} className="baui-month-grid">
					{weekdays(props.lang, weekStartsOn)}
					<tbody>
						{weeks.map((week) => (
							<tr key={week[0]}>
								{week.map((day) =>
									monthDay({
										...props,
										day,
										id,
										onKey,
										outside: day.slice(0, 7) !== date.slice(0, 7),
										selected: day === date,
									}),
								)}
							</tr>
						))}
					</tbody>
				</table>
			</div>
			{weeks.flat().map((day) => dayList({ ...props, day, id }))}
		</>
	);
};

export default MonthGrid;
