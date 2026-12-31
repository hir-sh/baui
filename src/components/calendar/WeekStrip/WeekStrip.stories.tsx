import { arabicLabels, calendarLabels, categories, events, logged } from "@stories/calendar";
import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Link from "@/components/actions/Link";
import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";

import WeekStrip from "./WeekStrip";

const labels = { events: calendarLabels.events, previousWeek: "Previous week", nextWeek: "Next week" };
const translations = { events: arabicLabels.events, previousWeek: "الأسبوع السابق", nextWeek: "الأسبوع التالي" };

export default { title: "Calendar/WeekStrip", component: WeekStrip };

export const Playground = example(
	"WeekStrip",
	{
		categories,
		events,
		labels,
		lang: "en-GB",
		defaultDate: "2026-12-08",
		now: "2026-12-10T20:50",
		weekStartsOn: 1,
		onDateChange: fn(),
	},
	({ lang, ...props }) => {
		const arabic = lang.startsWith("ar");
		return (
			<Panel aria-labelledby="week-title" style={{ maxInlineSize: "32rem" }}>
				<PanelHeader>
					<Heading id="week-title" level={2}>
						{arabic ? "هذا الأسبوع" : "This week"}
					</Heading>
					<Link href="#calendar">{arabic ? "التقويم" : "Calendar"}</Link>
				</PanelHeader>
				<WeekStrip
					{...props}
					aria-labelledby="week-title"
					labels={arabic ? translations : props.labels}
					lang={lang}
				/>
			</Panel>
		);
	},
	{
		lang: { control: "select", options: ["en-GB", "en-US", "de-DE", "ar-EG", "ja-JP"] },
		onDateChange: logged("onDateChange"),
	},
);

export const Translated = translated(Playground, { lang: "ar-EG", weekStartsOn: 6 });
