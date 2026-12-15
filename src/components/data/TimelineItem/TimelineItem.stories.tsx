import { example, translated } from "@stories/example";

import Timeline from "@/components/data/Timeline";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";

import TimelineItem from "./TimelineItem";

export default { title: "Data/TimelineItem", component: TimelineItem };

export const Playground = example(
	"TimelineItem",
	{
		children: "Refund failed",
		dateTime: "2026-12-15T11:02",
		time: "Dec 15, 11:02",
		tone: "danger",
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "28rem" }}>
			<Timeline aria-label={props.lang === "ar" ? "سجل الاسترداد" : "Refund history"}>
				<TimelineItem {...props} />
				<TimelineItem
					dateTime="2026-12-15T10:40"
					time={props.lang === "ar" ? "١٥ ديسمبر، ١٠:٤٠" : "Dec 15, 10:40"}
				>
					<Text>{props.lang === "ar" ? "طُلب استرداد المبلغ" : "Refund requested"}</Text>
				</TimelineItem>
			</Timeline>
		</Panel>
	),
);

export const Translated = translated(Playground, {
	children: "تعذّر استرداد المبلغ لأن البطاقة منتهية الصلاحية",
	time: "١٥ ديسمبر، ١١:٠٢",
});
