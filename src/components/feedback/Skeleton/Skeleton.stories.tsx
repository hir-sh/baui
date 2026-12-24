import { example } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Skeleton from "./Skeleton";

export default { title: "Feedback/Skeleton", component: Skeleton };

export const Playground = example("Skeleton", { shape: "text" }, (props) => (
	<Panel aria-labelledby="skeleton-orders" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
		<Stack gap="md">
			<Heading id="skeleton-orders">{props.lang === "ar" ? "الطلبات الأخيرة" : "Recent orders"}</Heading>
			<Text size="md" tone="muted">
				<output>{props.lang === "ar" ? "جارٍ تحميل تفاصيل الطلبات…" : "Loading orders…"}</output>
			</Text>
			<Stack aria-busy="true" gap="sm">
				<Skeleton {...props} />
				{props.shape === "text" && <Skeleton shape="text" style={{ inlineSize: "65%" }} />}
			</Stack>
		</Stack>
	</Panel>
));

export const Translated = { ...Playground, args: { ...Playground.args, dir: "rtl", lang: "ar" } };
