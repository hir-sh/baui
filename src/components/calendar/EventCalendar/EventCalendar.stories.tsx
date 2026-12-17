import {
	arabicCategories,
	arabicEvents,
	arabicLabels,
	calendarLabels,
	categories,
	events,
	logged,
	postHref,
	routerLink,
} from "@stories/calendar";
import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Link from "@/components/actions/Link";

import EventCalendar from "./EventCalendar";

export default { title: "Calendar/EventCalendar", component: EventCalendar };

export const Playground = example(
	"EventCalendar",
	{
		categories,
		events,
		labels: calendarLabels,
		lang: "en-GB",
		defaultDate: "2026-12-10",
		now: "2026-12-10T10:15",
		weekStartsOn: 1,
		maxEventsPerDay: 3,
		eventHref: postHref,
		onDateChange: fn(),
		onSlotSelect: fn(),
		actions: <Link href="#posts">All posts</Link>,
	},
	({ lang, ...props }) =>
		lang.startsWith("ar") ? (
			<EventCalendar
				{...props}
				actions={<Link href="#posts">كل المنشورات</Link>}
				categories={arabicCategories}
				events={arabicEvents}
				labels={arabicLabels}
				lang={lang}
			/>
		) : (
			<EventCalendar {...props} lang={lang} />
		),
	{
		lang: { control: "select", options: ["en-GB", "en-US", "de-DE", "ar-EG", "ja-JP"] },
		eventHref: {
			control: "select",
			options: ["Post page", "None"],
			mapping: { "Post page": postHref, None: undefined },
		},
		renderEvent: {
			control: "select",
			options: ["Default", "Router link"],
			mapping: { Default: undefined, "Router link": routerLink },
		},
		onEventSelect: logged("onEventSelect"),
		onDateChange: logged("onDateChange"),
		onHiddenCategoriesChange: logged("onHiddenCategoriesChange"),
		onSlotSelect: logged("onSlotSelect"),
		onViewChange: logged("onViewChange"),
	},
);

// The Arabic example opens on the day timeline, so reviews cover both views.
export const Translated = translated(Playground, { lang: "ar-EG", weekStartsOn: 6, defaultView: "day" });
