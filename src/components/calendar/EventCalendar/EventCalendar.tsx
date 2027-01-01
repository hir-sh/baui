import { type CSSProperties, useId } from "react";

import CalendarToolbar from "@/components/calendar/CalendarToolbar";
import CategoryFilter from "@/components/calendar/CategoryFilter";
import DayTimeline from "@/components/calendar/DayTimeline";
import EventItem from "@/components/calendar/EventItem";
import MonthGrid from "@/components/calendar/MonthGrid";
import WeekGrid from "@/components/calendar/WeekGrid";
import WeekStrip from "@/components/calendar/WeekStrip";
import Panel from "@/components/layout/Panel";
import { addDays, addMonths, dateFormat, startOfWeek } from "@/shared/calendar/dates";
import { eventsOn, eventTime, joinLabel, type Placed, stateOf } from "@/shared/calendar/events";
import { classes } from "@/shared/classes";
import type { CalendarEvent, CalendarView, EventActions } from "@/types/calendar";

import type { EventCalendarProps } from "./props";
import { useCalendar } from "./useCalendar";

const levels = { 1: 2, 2: 3, 3: 4 } as const;

type Renderer = EventActions & Pick<EventCalendarProps, "categories" | "labels" | "lang">;

const renderer = ({ categories, labels, lang, ...actions }: Renderer) => {
	const kinds = new Map(categories.map((category) => [category.id, category]));
	return (entry: Placed<CalendarEvent>, variant: "card" | "chip" | "hour" | "row", style?: CSSProperties) => {
		const category = kinds.get(entry.event.category);
		const time = eventTime(entry, lang, labels.allDay);
		return (
			<EventItem
				key={entry.event.id}
				{...actions}
				card={variant === "card" || variant === "hour"}
				category={category}
				event={entry.event}
				label={joinLabel(lang, [entry.event.title, time, category?.label ?? "", stateOf(entry.event) ?? ""])}
				style={style}
				tabIndex={variant === "chip" ? -1 : undefined}
				time={variant === "row" || variant === "hour" ? time : undefined}
			/>
		);
	};
};

type Shown = ReturnType<typeof useCalendar> &
	Pick<EventCalendarProps, "categories" | "labels" | "lang"> & {
		item: ReturnType<typeof renderer>;
		/** Heading level of a day. */
		level: 2 | 3 | 4;
		titleId: string;
	};

const dayView = ({
	categories,
	current,
	grid,
	item,
	labels,
	lang,
	placed,
	select,
	selected,
	today,
	...props
}: Shown) => (
	<>
		<WeekStrip
			aria-labelledby={props.titleId}
			categories={categories}
			date={selected}
			events={props.visible}
			labels={labels}
			lang={lang}
			now={current}
			weekStartsOn={grid.weekStartsOn}
			onDateChange={select}
		/>
		<DayTimeline
			day={selected}
			entries={eventsOn(placed, selected)}
			item={(entry) => item(entry, "card")}
			labels={labels}
			lang={lang}
			now={selected === today ? current : undefined}
			onCreate={
				grid.onSlotSelect &&
				(() => {
					grid.onSlotSelect?.({ start: selected, end: addDays(selected, 1), allDay: true });
				})
			}
		/>
	</>
);

const weekView = ({
	current,
	grid: { onSlotSelect, weekStartsOn },
	hours,
	item,
	labels,
	lang,
	level,
	...props
}: Shown) => (
	<WeekGrid
		date={props.selected}
		entries={props.placed}
		hours={hours}
		item={(entry, style) => item(entry, "hour", style)}
		labelledBy={props.titleId}
		labels={labels}
		lang={lang}
		level={level}
		now={current}
		weekStartsOn={weekStartsOn}
		onOpen={
			labels.views &&
			((day, button) => {
				// The button leaves with the week, so the focus goes on to the switch, which now says "Day".
				const views = button.closest(".baui-event-calendar")?.querySelector(".baui-calendar-toolbar");
				views?.querySelector<HTMLInputElement>('input[value="day"]')?.focus();
				props.select(day);
				props.show("day");
			})
		}
		onSlotSelect={onSlotSelect}
	/>
);

const monthView = ({ grid, item, labels, lang, level, placed, select, selected, titleId, today }: Shown) => (
	<MonthGrid
		{...grid}
		date={selected}
		events={(day, row) => eventsOn(placed, day).map((entry) => item(entry, row ? "row" : "chip"))}
		labelledBy={titleId}
		labels={labels}
		lang={lang}
		level={level}
		today={today}
		onDateChange={select}
	/>
);

/** What each view shows, the title of its period and the date that is a number of steps away. */
const views = {
	day: {
		show: dayView,
		title: (lang: string, day: string) =>
			dateFormat(lang, { weekday: "short", day: "numeric", month: "short" }).format(Date.parse(day)),
		move: addDays,
	},
	week: {
		show: weekView,
		title: (lang: string, day: string, weekStartsOn: number) => {
			const first = startOfWeek(day, weekStartsOn);
			const range = dateFormat(lang, { day: "numeric", month: "short", year: "numeric" }).formatRange(
				Date.parse(first),
				Date.parse(addDays(first, 6)),
			);
			// In a narrow toolbar the title breaks after the dash, not before it.
			return range.replace(/\s–/u, "\u00a0–");
		},
		move: (day: string, count: number) => addDays(day, 7 * count),
	},
	month: {
		show: monthView,
		title: (lang: string, day: string) =>
			dateFormat(lang, { month: "long", year: "numeric" }).format(Date.parse(day)),
		move: addMonths,
	},
} satisfies Record<CalendarView, object>;

/**
 * Calendar of typed events with a category filter, a month grid with day lists, a week by the hour, a day timeline and
 * keyboard navigation.
 *
 * @use Appointments, deliveries and other dates to plan, seen by month, week or day.
 * @instead Calendar to pick a date.
 * @instead WeekStrip to choose a day of this week.
 * @instead Timeline for what happened in the past.
 * @tip For a team, make each person a category with a tone of their own. A press on a name hides or shows that person.
 * @tip Start with the week when people plan by the hour. Open an appointment in a Drawer, so the calendar stays in
 * view.
 * @avoid A table of your own because several people work at the same time. Make each person a category instead.
 */
const EventCalendar = ({
	actions,
	categories,
	className,
	headingLevel = 2,
	labels,
	lang,
	...props
}: EventCalendarProps) => {
	const titleId = useId();
	const calendar = useCalendar(props);
	const { grid, hidden, hide, native, select, selected, show, shown, today } = calendar;
	const view = views[shown];
	const item = renderer({ ...calendar.actions, categories, labels, lang });
	return (
		<Panel {...native} aria-labelledby={titleId} className={classes("baui-event-calendar", className)} lang={lang}>
			<CalendarToolbar
				labels={labels}
				level={headingLevel}
				title={view.title(lang, selected, grid.weekStartsOn)}
				titleId={titleId}
				view={shown}
				onMove={(step) => {
					select(step === 0 ? today : view.move(selected, step));
				}}
				onViewChange={show}
			>
				{actions}
			</CalendarToolbar>
			<CategoryFilter categories={categories} hidden={hidden} label={labels.categories} onChange={hide} />
			{view.show({ ...calendar, categories, item, labels, lang, level: levels[headingLevel], titleId })}
		</Panel>
	);
};

export default EventCalendar;
