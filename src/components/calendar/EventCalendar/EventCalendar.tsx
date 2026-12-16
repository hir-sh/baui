import { type ComponentPropsWithRef, type ReactNode, useId, useState } from "react";

import CalendarToolbar from "@/components/calendar/CalendarToolbar";
import CategoryFilter from "@/components/calendar/CategoryFilter";
import EventItem from "@/components/calendar/EventItem";
import MonthGrid from "@/components/calendar/MonthGrid";
import Panel from "@/components/layout/Panel";
import { addMonths, isoDay, localTime, wallClock } from "@/shared/calendarDates";
import { eventsOn, eventTime, joinLabel, type Placed, placeEvents } from "@/shared/calendarEvents";
import { classes } from "@/shared/classes";
import type {
	CalendarCategory,
	CalendarEvent,
	CalendarSlot,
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

const useControlled = <T,>(value: T | undefined, initial: () => T, onChange?: (next: T) => void) => {
	const [own, setOwn] = useState(initial);
	const update = (next: T) => {
		setOwn(next);
		onChange?.(next);
	};
	return [value ?? own, update] as const;
};

const none: readonly string[] = [];

const dayLevels = { 1: 2, 2: 3, 3: 4 } as const;

type Renderer = EventActions & Pick<EventCalendarProps, "categories" | "labels" | "lang">;

const renderer = ({ categories, labels, lang, ...actions }: Renderer) => {
	const kinds = new Map(categories.map((category) => [category.id, category]));
	return (entry: Placed<CalendarEvent>, row: boolean) => {
		const category = kinds.get(entry.event.category);
		const time = eventTime(entry, lang, labels.allDay);
		return (
			<EventItem
				key={entry.event.id}
				{...actions}
				category={category}
				event={entry.event}
				label={joinLabel(lang, [entry.event.title, time, category?.label ?? ""])}
				tabIndex={row ? undefined : -1}
				time={row ? time : undefined}
			/>
		);
	};
};

type Owned = "actions" | "categories" | "className" | "headingLevel" | "labels" | "lang";

const useCalendar = ({
	date,
	defaultDate,
	defaultHiddenCategories = none,
	eventHref,
	events,
	hiddenCategories,
	maxEventsPerDay = 3,
	now,
	onDateChange,
	onEventSelect,
	onHiddenCategoriesChange,
	onSlotSelect,
	renderEvent,
	weekStartsOn = 1,
	...native
}: Omit<EventCalendarProps, Owned>) => {
	const [clock] = useState(() => localTime(new Date()));
	const today = isoDay(wallClock(now ?? clock));
	const [value, select] = useControlled(date, () => defaultDate ?? today, onDateChange);
	const [hidden, hide] = useControlled(hiddenCategories, () => defaultHiddenCategories, onHiddenCategoriesChange);
	return {
		native,
		today,
		selected: isoDay(wallClock(value)),
		select,
		hidden,
		hide,
		placed: placeEvents(events.filter((event) => !hidden.includes(event.category))),
		actions: { eventHref, onEventSelect, renderEvent },
		grid: { max: Math.max(2, maxEventsPerDay), onSlotSelect, weekStartsOn },
	};
};

/** Month calendar of typed events with a category filter, day lists and keyboard navigation. */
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
	const { hidden, hide, native, placed, select, selected, today, ...calendar } = useCalendar(props);
	const item = renderer({ ...calendar.actions, categories, labels, lang });
	const title = new Intl.DateTimeFormat(lang, {
		calendar: "gregory",
		month: "long",
		timeZone: "UTC",
		year: "numeric",
	}).format(Date.parse(selected));
	return (
		<Panel {...native} aria-labelledby={titleId} className={classes("baui-event-calendar", className)} lang={lang}>
			<CalendarToolbar
				labels={labels}
				level={headingLevel}
				title={title}
				titleId={titleId}
				onMove={(step) => {
					select(step === 0 ? today : addMonths(selected, step));
				}}
			>
				{actions}
			</CalendarToolbar>
			<CategoryFilter categories={categories} hidden={hidden} label={labels.categories} onChange={hide} />
			<MonthGrid
				{...calendar.grid}
				date={selected}
				events={(day, row) => eventsOn(placed, day).map((entry) => item(entry, row))}
				labelledBy={titleId}
				labels={labels}
				lang={lang}
				level={dayLevels[headingLevel]}
				today={today}
				onDateChange={select}
			/>
		</Panel>
	);
};

export default EventCalendar;
