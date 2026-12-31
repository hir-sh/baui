import type { ReactNode } from "react";
import { fn } from "storybook/test";

import type { CalendarEvent } from "@/types/calendar";

import * as Ui from "../src";

const icon = (path: string) => (
	<Ui.Icon>
		<path d={path} />
	</Ui.Icon>
);

export const categories = [
	{
		id: "post",
		label: "Post",
		tone: "blue",
		icon: icon("M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm0 9 4.5-4.5 3 3L15 11l5 5"),
	},
	{ id: "story", label: "Story", tone: "pink", icon: icon("M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18zm0 5v8m-4-4h8") },
	{
		id: "reel",
		label: "Reel",
		tone: "peach",
		icon: icon("M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3zm6.5 2 4.5 3-4.5 3z"),
	},
	{
		id: "site",
		label: "Website change",
		tone: "lime",
		icon: icon("M3 7a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zm0 2h18"),
	},
	{
		id: "agent",
		label: "Agent run",
		tone: "lavender",
		icon: icon(
			"M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z",
		),
	},
	{ id: "campaign", label: "Campaign", tone: "yellow", icon: icon("M5 21V4m0 0h11l-2 4 2 4H5") },
] as const;

const at = (day: number, time: string, hours = 0.5) => {
	const start = `2026-12-${String(day).padStart(2, "0")}T${time}`;
	const end = new Date(Date.parse(`${start}Z`) + hours * 3_600_000).toISOString().slice(0, 16);
	return { start, end };
};

export const events = [
	{ id: "banner", title: "Holiday banner goes live", start: "2026-12-01", end: "2026-12-02", category: "site" },
	{ id: "guide", title: "Gift guide under $50", ...at(3, "10:00"), category: "post" },
	{ id: "roast", title: "Weekend roast spotlight", ...at(5, "11:30"), category: "post" },
	{ id: "behind", title: "Behind the roastery", ...at(7, "18:00"), category: "reel" },
	{ id: "keywords", title: "Keyword research", ...at(8, "09:00", 1), category: "agent" },
	{ id: "loved", title: "Most loved blends of 2026", ...at(8, "14:00"), category: "post" },
	{ id: "pages", title: "Two product pages improved", ...at(8, "16:00"), category: "site" },
	{ id: "prices", title: "Competitor price watch", ...at(9, "07:00", 1), category: "agent" },
	{ id: "latte", title: "Latte art in 30 seconds", ...at(9, "12:00"), category: "reel" },
	{ id: "farmers", title: "Meet the farmers of Huila", ...at(10, "09:30"), category: "post" },
	{ id: "report", title: "Weekly report", ...at(10, "13:00", 1), category: "agent" },
	{ id: "wrap", title: "Gift wrapping station", ...at(10, "15:00"), category: "story", canceled: "Canceled" },
	{ id: "sweater", title: "Ugly sweater giveaway", ...at(10, "17:00"), category: "reel", waiting: "Needs your OK" },
	{ id: "advent", title: "Advent calendar, day 12", ...at(12, "11:30"), category: "post" },
	{ id: "gifts", title: "Last-minute gifts week", start: "2026-12-14", end: "2026-12-21", category: "campaign" },
	{ id: "sync", title: "Inventory sync", ...at(15, "08:00", 1), category: "agent" },
	{ id: "cutoff", title: "Shipping cutoff reminder", ...at(17, "12:00"), category: "story" },
	{ id: "favourite", title: "Customer favourite of 2014", ...at(19, "11:30"), category: "post" },
	{
		id: "brewing",
		title: "The complete guide to brewing better coffee at home this winter, from grind size to water",
		...at(22, "13:00"),
		category: "post",
	},
	{ id: "eve", title: "Christmas Eve", start: "2026-12-24", end: "2026-12-25", category: "campaign" },
	{ id: "carousel", title: "The Christmas carousel", ...at(24, "11:30"), category: "post" },
	{ id: "numbers", title: "2026 in numbers", ...at(29, "11:30"), category: "post" },
	{
		id: "top",
		title: "Our top ten coffees of 2026",
		start: "2027-01-01T11:30",
		end: "2027-01-01T12:00",
		category: "post",
	},
	{ id: "new", title: "New year, new roasts", start: "2027-01-02T11:30", end: "2027-01-02T12:00", category: "reel" },
];

export const calendarLabels = {
	previous: "Previous month",
	next: "Next month",
	today: "Today",
	categories: "Show categories",
	allDay: "All day",
	noEvents: "Nothing planned yet.",
	newEvent: "Plan a post",
	more: (count: number) => `+${String(count)} more`,
	events: (count: number) => (count === 1 ? "1 event" : `${String(count)} events`),
	views: {
		name: "View",
		day: "Day",
		week: "Week",
		month: "Month",
		previousDay: "Previous day",
		nextDay: "Next day",
		previousWeek: "Previous week",
		nextWeek: "Next week",
	},
	now: (time: string) => `Now, ${time}`,
};

const arabicCount = (count: number) => count.toLocaleString("ar-EG");

export const arabicCategories = categories.map((category) => ({
	...category,
	label: {
		post: "منشور",
		story: "قصة",
		reel: "مقطع قصير",
		site: "تغيير في الموقع",
		agent: "مهمة وكيل",
		campaign: "حملة",
	}[category.id],
}));

const arabicTitles: Record<string, string> = {
	farmers: "تعرّف على مزارعي هويلا",
	report: "التقرير الأسبوعي",
	wrap: "ركن تغليف الهدايا",
	sweater: "مسابقة السترة الشتوية",
	gifts: "أسبوع هدايا اللحظة الأخيرة",
	brewing: "الدليل الكامل لتحضير قهوة أفضل في المنزل هذا الشتاء من درجة الطحن إلى الماء",
};

export const arabicEvents = events.map((event) => ({
	...event,
	title: arabicTitles[event.id] ?? event.title,
	...("waiting" in event && { waiting: "بانتظار موافقتك" }),
	...("canceled" in event && { canceled: "ملغى" }),
}));

export const arabicLabels = {
	previous: "الشهر السابق",
	next: "الشهر التالي",
	today: "اليوم",
	categories: "إظهار الفئات",
	allDay: "طوال اليوم",
	noEvents: "لا شيء مخطط بعد.",
	newEvent: "خطط لمنشور",
	more: (count: number) => `+${arabicCount(count)} أخرى`,
	events: (count: number) => `${arabicCount(count)} أحداث`,
	views: {
		name: "طريقة العرض",
		day: "يوم",
		week: "أسبوع",
		month: "شهر",
		previousDay: "اليوم السابق",
		nextDay: "اليوم التالي",
		previousWeek: "الأسبوع السابق",
		nextWeek: "الأسبوع التالي",
	},
	now: (time: string) => `الآن، ${time}`,
};

/** A Storybook control for a callback: log its calls in the Actions panel or leave it out. */
export const logged = (name: string) => ({
	control: "select",
	options: ["Log", "None"],
	mapping: { Log: fn().mockName(name), None: undefined },
});

export const postHref = (event: CalendarEvent) => `#${event.id}`;

/** Stands in for a router link that receives the event slot's props. */
export const routerLink = (event: CalendarEvent, { children, ...slot }: { children: ReactNode; tabIndex?: number }) => (
	<a {...slot} href={`#/posts/${event.id}`}>
		{children}
	</a>
);
