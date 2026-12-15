import { example, translated } from "@stories/example";

import TimelineItem from "@/components/data/TimelineItem";
import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";

import Timeline from "./Timeline";

export default { title: "Data/Timeline", component: Timeline };

const english = (
	<>
		<TimelineItem dateTime="2026-12-14T16:20" time="Dec 14, 16:20" tone="success">
			<strong>Delivered</strong>
			<Text tone="muted">Left at the front desk</Text>
		</TimelineItem>
		<TimelineItem dateTime="2026-12-13T08:05" time="Dec 13, 08:05">
			<strong>Shipped</strong>
			<Text tone="muted">Packed by Jonas Weber</Text>
		</TimelineItem>
		<TimelineItem dateTime="2026-12-12T09:14" time="Dec 12, 09:14">
			<strong>Paid</strong>
		</TimelineItem>
	</>
);

const arabic = (
	<>
		<TimelineItem dateTime="2026-12-14T16:20" time="١٤ ديسمبر، ١٦:٢٠" tone="success">
			<strong>تم التسليم</strong>
			<Text tone="muted">تُرك لدى مكتب الاستقبال في الطابق الأرضي</Text>
		</TimelineItem>
		<TimelineItem dateTime="2026-12-13T08:05" time="١٣ ديسمبر، ٠٨:٠٥">
			<strong>تم الشحن</strong>
			<Text tone="muted">جهّزه يوناس فيبر</Text>
		</TimelineItem>
		<TimelineItem dateTime="2026-12-12T09:14" time="١٢ ديسمبر، ٠٩:١٤">
			<strong>تم الدفع</strong>
		</TimelineItem>
	</>
);

export const Playground = example("Timeline", { "aria-label": "Order history" }, (props) => (
	<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
		<PanelHeader>
			<Heading>{props.lang === "ar" ? "سجل الطلب" : "Order history"}</Heading>
		</PanelHeader>
		<Timeline {...props}>{props.lang === "ar" ? arabic : english}</Timeline>
	</Panel>
));

export const Translated = translated(Playground, { "aria-label": "سجل الطلب" });
