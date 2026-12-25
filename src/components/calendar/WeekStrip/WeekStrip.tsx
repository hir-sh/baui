import { type ComponentPropsWithRef, type KeyboardEvent, type Ref, useEffect, useId, useRef, useState } from "react";

import { useControlled } from "@/hooks/useControlled";
import { addDays, dateFormat, dayOf, deviceTime, moveStripDay, startOfWeek, wallClock } from "@/shared/calendar/dates";
import { eventsOn, joinLabel, placeEvents } from "@/shared/calendar/events";
import { classes } from "@/shared/classes";
import { followsMove, forgetMove, pendMove, shortcut } from "@/shared/rove";
import type { CalendarEvent, EventCalendarLabels } from "@/types/calendar";

type WeekStripProps = Omit<ComponentPropsWithRef<"fieldset">, "children" | "defaultValue" | "onChange"> & {
	/** BCP 47 language for weekday and date names. Set dir on a parent for right-to-left text. */
	lang: string;
	/** Translated event count for each day's accessible name. */
	labels: Pick<EventCalendarLabels, "events">;
	/** Events that mark their days with up to three dots. Malformed dates throw a RangeError. */
	events?: readonly CalendarEvent[];
	/** Selected ISO date, such as 2026-12-10. The strip shows its week. */
	date?: string;
	/** Initial date when date is not controlled. Defaults to today. */
	defaultDate?: string;
	/** Called with the ISO date chosen by a tap or a key. Page keys and arrows past the ends change the week. */
	onDateChange?: (date: string) => void;
	/** Current wall-clock time, such as 2026-12-10T09:30. Pass it when rendering on a server. Defaults to the device clock. */
	now?: string;
	/** First weekday, from 0 for Sunday to 6 for Saturday. */
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

const none: readonly CalendarEvent[] = [];

const names = (lang: string) => ({
	full: dateFormat(lang, { dateStyle: "full" }),
	weekday: dateFormat(lang, { weekday: "short" }),
	day: dateFormat(lang, { day: "numeric" }),
});

interface DayProps {
	day: string;
	count: number;
	format: ReturnType<typeof names>;
	group: string;
	/** Place in the week. Inputs keep it across weeks, so focus survives a week change. */
	index: number;
	label: string;
	/** Set on the selected day. */
	ref: Ref<HTMLInputElement> | undefined;
	selected: boolean;
	today: boolean;
	onKey: (event: KeyboardEvent<HTMLInputElement>) => void;
	onSelect: (day: string) => void;
}

const weekDay = ({ count, day, format, group, index, label, onKey, onSelect, ref, selected, today }: DayProps) => {
	const time = wallClock(day);
	return (
		<label key={index} className="baui-week-day">
			<input
				ref={ref}
				aria-current={today ? "date" : undefined}
				aria-label={label}
				checked={selected}
				name={group}
				type="radio"
				value={day}
				onBlur={(event) => {
					forgetMove(event.currentTarget.closest("fieldset"));
				}}
				onChange={() => {
					onSelect(day);
				}}
				onKeyDown={onKey}
			/>
			<span aria-hidden="true">
				<span>{format.weekday.format(time)}</span>
				<span>{format.day.format(time)}</span>
				<span>
					{Array.from({ length: Math.min(count, 3) }, (_, dot) => (
						<span key={dot} />
					))}
				</span>
			</span>
		</label>
	);
};

/** Focus follows a keyboard move once the caller selects the requested day, unless focus has moved on. */
const useFollowKeys = (selected: string) => {
	const dayRef = useRef<HTMLInputElement>(null);
	useEffect(() => {
		const strip = dayRef.current?.closest("fieldset");
		if (strip && followsMove(strip, selected)) {
			dayRef.current?.focus();
		}
	}, [selected]);
	return dayRef;
};

/**
 * One week of selectable days with event dots. Name it with aria-label or aria-labelledby.
 *
 * @use The days of one week to choose from, above a day's appointments.
 * @instead EventCalendar for a month.
 * @instead Calendar for any date.
 */
const WeekStrip = ({
	className,
	date,
	defaultDate,
	events = none,
	labels,
	lang,
	now,
	onDateChange,
	weekStartsOn = 1,
	...props
}: WeekStripProps) => {
	const groupId = useId();
	const [clock] = useState(deviceTime);
	const today = dayOf(now ?? clock);
	const [value, select] = useControlled(date, () => defaultDate ?? today, onDateChange);
	const selected = dayOf(value);
	const dayRef = useFollowKeys(selected);
	const onKey = (event: KeyboardEvent<HTMLInputElement>) => {
		const rtl = event.currentTarget.matches(":dir(rtl)");
		const next = shortcut(event)
			? undefined
			: moveStripDay(event.currentTarget.value, event.key, { rtl, weekStartsOn });
		pendMove(event.currentTarget.closest("fieldset"), next);
		if (next !== undefined) {
			event.preventDefault();
			select(next);
		}
	};
	const placed = placeEvents(events);
	const format = names(lang);
	const first = startOfWeek(selected, weekStartsOn);
	return (
		<fieldset {...props} className={classes("baui-week-strip", className)} lang={lang}>
			<div className="baui-week-days">
				{Array.from({ length: 7 }, (_, index) => {
					const day = addDays(first, index);
					const count = eventsOn(placed, day).length;
					return weekDay({
						count,
						day,
						format,
						group: groupId,
						index,
						label: joinLabel(lang, [format.full.format(wallClock(day)), labels.events(count)]),
						onKey,
						onSelect: select,
						ref: day === selected ? dayRef : undefined,
						selected: day === selected,
						today: day === today,
					});
				})}
			</div>
		</fieldset>
	);
};

export default WeekStrip;
