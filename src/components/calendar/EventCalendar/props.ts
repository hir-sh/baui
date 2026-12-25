import type { ComponentPropsWithRef, ReactNode } from "react";

import type {
	CalendarCategory,
	CalendarEvent,
	CalendarSlot,
	CalendarView,
	EventActions,
	EventCalendarLabels,
} from "@/types/calendar";

export type EventCalendarProps = Omit<ComponentPropsWithRef<"section">, "children" | "onChange"> &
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
		/** Period to show. The week view has a column by the hour for each day, or a list of days when there is little room. The day view lists one day as a timeline under a week strip. Name their step buttons with labels.views. */
		view?: CalendarView;
		/** Initial view when view is not controlled. Defaults to month. A week or day view needs labels.views to name its step buttons. */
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
		/** First and last hour that the week view always shows, from 0 to 24. Defaults to 8 and 18. Events add earlier and later ones. The line of the current time shows only among them. */
		hours?: readonly [first: number, last: number];
		/** Called to create an event: from a day's list for that day, in the week view also for a free hour. Needs labels.newEvent. */
		onSlotSelect?: (slot: CalendarSlot) => void;
	};
