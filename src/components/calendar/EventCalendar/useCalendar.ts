import { useState } from "react";

import { useControlled } from "@/hooks/useControlled";
import { dayOf, deviceTime } from "@/shared/calendar/dates";
import { placeEvents } from "@/shared/calendar/events";
import type { EventActions } from "@/types/calendar";

import type { EventCalendarProps } from "./props";

const none: readonly string[] = [];
const usualHours = [8, 18] as const;

type Owned = "actions" | "categories" | "className" | "headingLevel" | "labels" | "lang";

/** State of the calendar: its date, view and hidden categories, each controlled or not. */
export const useCalendar = ({
	date,
	defaultDate,
	defaultHiddenCategories = none,
	defaultView = "month",
	eventHref,
	events,
	hiddenCategories,
	hours = usualHours,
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
	const actions: EventActions = { eventHref, onEventSelect, renderEvent };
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
		actions,
		hours,
		grid: { max: Math.max(2, maxEventsPerDay), onSlotSelect, weekStartsOn },
	};
};
