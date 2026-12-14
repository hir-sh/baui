import { example } from "@stories/example";

import Heading from "@/components/foundations/Heading";
import Text from "@/components/foundations/Text";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Progress from "./Progress";

export default { title: "Feedback/Progress", component: Progress };

export const Playground = example(
	"Progress",
	{ "aria-labelledby": "packed", value: 18, max: 30 },
	(props) => {
		const format = new Intl.NumberFormat(props.lang ?? "en", { style: "percent" });
		const max = Number(props.max);
		const fraction = Math.min(1, Math.max(0, Number(props.value) / (max > 0 ? max : 1)));
		return (
			<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
				<Stack gap="md">
					<Cluster justify="between">
						<Heading id="packed">{props.lang === "ar" ? "تجهيز الطلبات للشحن" : "Packing orders"}</Heading>
						{Number.isFinite(fraction) && (
							<Text tone="muted" tabular>
								{format.format(fraction)}
							</Text>
						)}
					</Cluster>
					<Progress {...props} />
				</Stack>
			</Panel>
		);
	},
	{ value: { control: "number" } },
);

export const Translated = { ...Playground, args: { ...Playground.args, dir: "rtl", lang: "ar" } };
