import { type ComponentPropsWithRef, type ReactNode, useId, useState } from "react";

import CalendarToolbar from "@/components/calendar/CalendarToolbar";
import CategoryFilter from "@/components/calendar/CategoryFilter";
import DayTimeline from "@/components/calendar/DayTimeline";
import EventItem from "@/components/calendar/EventItem";
import MonthGrid from "@/components/calendar/MonthGrid";
import WeekStrip from "@/components/calendar/WeekStrip";
import Panel from "@/components/layout/Panel";
import { useControlled } from "@/hooks/useControlled";
import { addDays, addMonths, dateFormat, dayOf, deviceTime } from "@/shared/calendarDates";
import { eventsOn, eventTime, joinLabel, type Placed, placeEvents } from "@/shared/calendarEvents";
import { classes } from "@/shared/classes";
import type {
	CalendarCategory,
	CalendarEvent,
	CalendarSlot,
	CalendarView,
	EventActions,
	EventCalendarLabels,
} from "@/types/calendar";

type EventCalendarProps = Omit<ComponentPropsWithRef<"section">, "children" | "onChange"> &
	EventActions & {
		/** Events in any order. Each references a category id. Malformed dates throw a RangeError. */
		events: readonly CalendarEvent[];
		/** Categories in legend order. */
		categories: readonly CalendarCategory[];
		/** BCP 47 language for dates, times and list punctuation. Set dir on a parent for right-to-left text. */
		lang: string;
		/** Translated visible text and accessible names. */
		labels: EventCalendarLabels;
		/** Selected ISO date, such as 2026-12-10. The view shows the period around it. */
		date?: string;
		/** Initial date when date is not controlled. Defaults to today. */
		defaultDate?: string;
		/** Called with the ISO date chosen by a click, a key or the toolbar. */
		onDateChange?: (date: string) => void;
		/** Period to show. The day view lists one day as a timeline under a week strip. Name its step buttons with labels.views. */
		view?: CalendarView;
		/** Initial view when view is not controlled. Defaults to month. A day view needs labels.views to name its step buttons. */
		defaultView?: CalendarView;
		/** Called with the view chosen in the view switch, which needs labels.views. */
		onViewChange?: (view: CalendarView) => void;
		/** Category ids whose events are hidden. */
		hiddenCategories?: readonly string[];
		/** Initial hidden categories when hiddenCategories is not controlled. */
		defaultHiddenCategories?: readonly string[];
		/** Called with the hidden category ids after a legend chip changes. */
		onHiddenCategoriesChange?: (hidden: readonly string[]) => void;
		/** Current wall-clock time, such as 2026-12-10T09:30. Pass it when rendering on a server. Defaults to the device clock. */
		now?: string;
		/** First weekday, from 0 for Sunday to 6 for Saturday. */
		weekStartsOn?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
		/** Level of the period heading. Use 1 when it is the page title. */
		headingLevel?: 1 | 2 | 3;
		/** Extra toolbar controls, such as a link to all posts. */
		actions?: ReactNode;
		/** Rows of events in a month view day, counting the overflow control. At least 2. */
		maxEventsPerDay?: number;
		/** Called from a day's list to create an event on that day. Needs labels.newEvent. */
		onSlotSelect?: (slot: CalendarSlot) => void;
	};

const none: readonly string[] = [];

const dayLevels = { 1: 2, 2: 3, 3: 4 } as const;

type Renderer = EventActions & Pick<EventCalendarProps, "categories" | "labels" | "lang">;

const renderer = ({ categories, labels, lang, ...actions }: Renderer) => {
	const kinds = new Map(categories.map((category) => [category.id, category]));
	return (entry: Placed<CalendarEvent>, variant: "card" | "chip" | "row") => {
		const category = kinds.get(entry.event.category);
		const time = eventTime(entry, lang, labels.allDay);
		return (
			<EventItem
				key={entry.event.id}
				{...actions}
				card={variant === "card"}
				category={category}
				event={entry.event}
				label={joinLabel(lang, [entry.event.title, time, category?.label ?? ""])}
				tabIndex={variant === "chip" ? -1 : undefined}
				time={variant === "row" ? time : undefined}
			/>
		);
	};
};

type Owned = "actions" | "categories" | "className" | "headingLevel" | "labels" | "lang";

const useCalendar = ({
	date,
	defaultDate,
	defaultHiddenCategories = none,
	defaultView = "month",
	eventHref,
	events,
	hiddenCategories,
	maxEventsPerDay = 3,
	now,
	onDateChange,
	onEventSelect,
	onHiddenCategoriesChange,
	onSlotSelect,
	onViewChange,
	renderEvent,
	view,
	weekStartsOn = 1,
	...native
}: Omit<EventCalendarProps, Owned>) => {
	const [clock] = useState(deviceTime);
	const current = now ?? clock;
	const today = dayOf(current);
	const [value, select] = useControlled(date, () => defaultDate ?? today, onDateChange);
	const [hidden, hide] = useControlled(hiddenCategories, () => defaultHiddenCategories, onHiddenCategoriesChange);
	const [shown, show] = useControlled(view, () => defaultView, onViewChange);
	const visible = events.filter((event) => !hidden.includes(event.category));
	return {
		native,
		current,
		today,
		selected: dayOf(value),
		select,
		hidden,
		hide,
		shown,
		show,
		visible,
		placed: placeEvents(visible),
		actions: { eventHref, onEventSelect, renderEvent },
		grid: { max: Math.max(2, maxEventsPerDay), onSlotSelect, weekStartsOn },
	};
};

type Calendar = ReturnType<typeof useCalendar>;

const titleOf = (lang: string, day: string, view: CalendarView) =>
	dateFormat(
		lang,
		view === "day" ? { weekday: "short", day: "numeric", month: "short" } : { month: "long", year: "numeric" },
	).format(Date.parse(day));

type Day = Calendar &
	Pick<EventCalendarProps, "labels" | "lang"> & { item: ReturnType<typeof renderer>; titleId: string };

const dayView = ({ current, grid, item, labels, lang, placed, select, selected, titleId, today, visible }: Day) => (
	<>
		<WeekStrip
			aria-labelledby={titleId}
			date={selected}
			events={visible}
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

/**
 * Calendar of typed events with a category filter, a month grid with day lists, a day timeline and keyboard
 * navigation.
 *
 * @use Appointments, deliveries and other dates to plan, seen by month or day.
 * @instead Calendar to pick a date.
 * @instead WeekStrip to choose a day of this week.
 * @instead Timeline for what happened in the past.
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
	const { hidden, hide, native, placed, select, selected, show, shown, today } = calendar;
	const item = renderer({ ...calendar.actions, categories, labels, lang });
	const move = shown === "day" ? addDays : addMonths;
	return (
		<Panel {...native} aria-labelledby={titleId} className={classes("baui-event-calendar", className)} lang={lang}>
			<CalendarToolbar
				labels={labels}
				level={headingLevel}
				title={titleOf(lang, selected, shown)}
				titleId={titleId}
				view={shown}
				onMove={(step) => {
					select(step === 0 ? today : move(selected, step));
				}}
				onViewChange={show}
			>
				{actions}
			</CalendarToolbar>
			<CategoryFilter categories={categories} hidden={hidden} label={labels.categories} onChange={hide} />
			{shown === "day" ? (
				dayView({ ...calendar, item, labels, lang, titleId })
			) : (
				<MonthGrid
					{...calendar.grid}
					date={selected}
					events={(day, row) => eventsOn(placed, day).map((entry) => item(entry, row ? "row" : "chip"))}
					labelledBy={titleId}
					labels={labels}
					lang={lang}
					level={dayLevels[headingLevel]}
					today={today}
					onDateChange={select}
				/>
			)}
		</Panel>
	);
};

export default EventCalendar;
