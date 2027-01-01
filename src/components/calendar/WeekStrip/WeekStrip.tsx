import { type ComponentPropsWithRef, type KeyboardEvent, type Ref, useId, useState } from "react";

import IconButton from "@/components/actions/IconButton";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import { useControlled } from "@/hooks/useControlled";
import { addDays, dateFormat, dayOf, deviceTime, startOfWeek, wallClock } from "@/shared/calendar/dates";
import { eventsOn, joinLabel, placeEvents } from "@/shared/calendar/events";
import { classes } from "@/shared/classes";
import { forgetMove } from "@/shared/rove";
import type { CalendarCategory, CalendarEvent, EventCalendarLabels } from "@/types/calendar";

import { useWeekKeys } from "./useWeekKeys";

type WeekStripProps = Omit<ComponentPropsWithRef<"fieldset">, "children" | "defaultValue" | "onChange"> & {
	/** BCP 47 language for weekday and date names. Set dir on a parent for right-to-left text. */
	lang: string;
	/** Translated event count for each day's accessible name, and the names of the week buttons. The buttons show once both have a name. */
	labels: Pick<EventCalendarLabels, "events"> & {
		/** Name of the button that selects the same day a week earlier, such as "Previous week". */
		previousWeek?: string | undefined;
		/** Name of the button that selects the same day a week later, such as "Next week". */
		nextWeek?: string | undefined;
	};
	/** Events that mark their days with up to three dots. Malformed dates throw a RangeError. */
	events?: readonly CalendarEvent[];
	/** Kinds of the events. With them each dot has the color of its event, and a day shows its different kinds first. */
	categories?: readonly CalendarCategory[];
	/** Selected ISO date, such as 2026-12-10. The strip shows its week. */
	date?: string;
	/** Initial date when date is not controlled. Defaults to today. */
	defaultDate?: string;
	/** Called with the ISO date chosen by a tap, a key or a week button. Page keys and arrows past the ends change the week. */
	onDateChange?: (date: string) => void;
	/** Current wall-clock time, such as 2026-12-10T09:30. Pass it when rendering on a server. Defaults to the device clock. */
	now?: string;
	/** First weekday, from 0 for Sunday to 6 for Saturday. */
	weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
};

const none = [] as const;

type Tone = CalendarCategory["tone"] | undefined;

/** Up to three. Different tones come first, so two events of one kind never hide another kind. */
const dotsOf = (tones: readonly Tone[]) => {
	const isFirst = (tone: Tone, index: number) => tones.indexOf(tone) === index;
	const repeats = tones.filter((tone, index) => !isFirst(tone, index));
	return [...tones.filter(isFirst), ...repeats].slice(0, 3);
};

const names = (lang: string) => ({
	full: dateFormat(lang, { dateStyle: "full" }),
	weekday: dateFormat(lang, { weekday: "short" }),
	day: dateFormat(lang, { day: "numeric" }),
});

interface DayProps {
	day: string;
	/** One tone for each of its dots. */
	dots: readonly Tone[];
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

const weekDay = ({ day, dots, format, group, index, label, onKey, onSelect, ref, selected, today }: DayProps) => {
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
					{Array.from({ length: dots.length }, (_, dot) => (
						<span key={dot} data-tone={dots[dot]} />
					))}
				</span>
			</span>
		</label>
	);
};

interface StepProps {
	labels: WeekStripProps["labels"];
	/** The day that a button moved to, for screen readers. Keys move the focus, which tells the day by itself. */
	reached: string | undefined;
	onStep: (days: number) => void;
}

const weekButtons = ({ labels: { nextWeek, previousWeek }, onStep, reached }: StepProps) => {
	if (previousWeek === undefined || nextWeek === undefined) {
		return undefined;
	}
	const step = (label: string, days: number) => (
		<IconButton
			aria-label={label}
			variant="quiet"
			onClick={() => {
				onStep(days);
			}}
		>
			<span aria-hidden="true" className="baui-chevron" data-toward={days < 0 ? "start" : "end"} />
		</IconButton>
	);
	return (
		<div className="baui-week-steps">
			{step(previousWeek, -7)}
			{step(nextWeek, 7)}
			<VisuallyHidden>
				<output>{reached}</output>
			</VisuallyHidden>
		</div>
	);
};

/**
 * One week of selectable days with event dots. Name it with aria-label or aria-labelledby.
 *
 * @use The days of one week to choose from, above a day's appointments.
 * @instead EventCalendar for a month.
 * @instead Calendar for any date.
 * @tip Pass `categories` where people see what the colors mean, such as above a list that names the kinds.
 * @avoid Choosing a day months ahead with it. People would go through every week.
 */
const WeekStrip = ({
	categories = none,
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
	const [reached, setReached] = useState<string>();
	const { dayRef, onKey } = useWeekKeys({ select, selected, weekStartsOn });
	const placed = placeEvents(events);
	const tones = new Map(categories.map(({ id, tone }) => [id, tone]));
	const format = names(lang);
	const first = startOfWeek(selected, weekStartsOn);
	return (
		<fieldset {...props} className={classes("baui-week-strip", className)} lang={lang}>
			<div className="baui-week-days">
				{Array.from({ length: 7 }, (_, index) => {
					const day = addDays(first, index);
					const kinds = eventsOn(placed, day).map(({ event }) => tones.get(event.category));
					return weekDay({
						day,
						dots: dotsOf(kinds),
						format,
						group: groupId,
						index,
						label: joinLabel(lang, [format.full.format(wallClock(day)), labels.events(kinds.length)]),
						onKey,
						onSelect: select,
						ref: day === selected ? dayRef : undefined,
						selected: day === selected,
						today: day === today,
					});
				})}
			</div>
			{weekButtons({
				labels,
				onStep: (days) => {
					const next = addDays(selected, days);
					setReached(format.full.format(wallClock(next)));
					select(next);
				},
				reached,
			})}
		</fieldset>
	);
};

export default WeekStrip;
