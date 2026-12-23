import { example, translated } from "@stories/example";

import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import ProgressCircle from "./ProgressCircle";

export default { title: "Feedback/ProgressCircle", component: ProgressCircle };

export const Playground = example("ProgressCircle", { "aria-label": "Profile complete", value: 0.72 }, (props) => (
	<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "24rem" }}>
		<Cluster style={{ alignItems: "center" }}>
			<ProgressCircle {...props} />
			<Text weight="strong">
				{new Intl.NumberFormat(props.lang === "ar" ? "ar-EG" : "en", { style: "percent" }).format(
					// As on the ring, a max of zero or less counts as 1.
					props.value / (props.max !== undefined && props.max > 0 ? props.max : 1),
				)}
			</Text>
			<Text tone="muted">{props["aria-label"]}</Text>
		</Cluster>
	</Panel>
));

export const Translated = translated(Playground, { "aria-label": "اكتمال الملف الشخصي" });
