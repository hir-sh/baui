import type { ComponentProps } from "react";

import type * as Ui from "../../../src";
import type { Plan } from "../data/events";
import { iso, isoTime, type Texts } from "../text";

type CalendarProps = ComponentProps<typeof Ui.EventCalendar>;

export const labelsOf = ({ count, plural, say }: Texts): CalendarProps["labels"] => ({
	previous: say("Month before", "الشهر السابق"),
	next: say("Month after", "الشهر التالي"),
	today: say("Today", "اليوم"),
	categories: say("Show", "عرض"),
	allDay: say("All day", "طوال اليوم"),
	noEvents: say("Nothing planned.", "لا شيء مخطط."),
	newEvent: say("New event", "حدث جديد"),
	more: (value) => say(`${count(value)} more`, `${count(value)} أخرى`),
	events: (value) =>
		plural(
			value,
			{ one: "# event", other: "# events" },
			{ one: "حدث واحد", two: "حدثان", few: "# أحداث", many: "# حدثًا", other: "# حدث" },
		),
	views: {
		name: say("View", "طريقة العرض"),
		day: say("Day", "يوم"),
		week: say("Week", "أسبوع"),
		month: say("Month", "شهر"),
		previousDay: say("Day before", "اليوم السابق"),
		nextDay: say("Day after", "اليوم التالي"),
		previousWeek: say("Week before", "الأسبوع السابق"),
		nextWeek: say("Week after", "الأسبوع التالي"),
	},
	now: (time) => say(`Now, ${time}`, `الآن، ${time}`),
});

export const toEvent = (plan: Plan, title: string): CalendarProps["events"][number] => ({
	id: plan.id,
	title,
	category: plan.kind,
	...(plan.from === undefined
		? { start: iso(plan.day), end: iso((plan.until ?? plan.day) + 1) }
		: { start: isoTime(plan.day, plan.from), end: isoTime(plan.day, plan.to ?? plan.from + 30) }),
});
