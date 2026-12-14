import { example } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Status from "./Status";

export default { title: "Feedback/Status", component: Status };

export const Playground = example("Status", { children: "24 orders imported.", tone: "success" }, (props) => (
	<Panel aria-labelledby="import-title" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
		<Stack gap="md">
			<Stack gap="xs">
				<Heading id="import-title">{props.lang === "ar" ? "استيراد الطلبات" : "Order import"}</Heading>
				<Text size="md" tone="muted">
					<bdi>orders.csv</bdi>
				</Text>
			</Stack>
			<Status {...props} />
		</Stack>
	</Panel>
));

export const Translated = {
	...Playground,
	name: "Import in progress",
	args: {
		dir: "rtl",
		lang: "ar",
		tone: "info",
		children: "جارٍ استيراد الطلبات. يمكنك متابعة العمل وسنخبرك عند اكتمال الاستيراد.",
	},
};
