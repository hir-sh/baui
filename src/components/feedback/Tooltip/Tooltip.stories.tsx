import { example } from "@stories/example";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Tooltip from "./Tooltip";

export default { title: "Feedback/Tooltip", component: Tooltip };

export const Playground = example(
	"Tooltip",
	{ tip: "Includes tax and shipping", children: "Total", disabled: false, side: "top", onOpenChange: fn() },
	(props) => (
		<Panel aria-labelledby="total" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "28rem" }}>
			<Cluster justify="between">
				<Heading id="total">{props.lang === "ar" ? "١٢٨٫٥٠ يورو" : "€128.50"}</Heading>
				<Tooltip {...props} />
			</Cluster>
		</Panel>
	),
	{ onOpenChange: { control: "select", options: ["Log", "None"], mapping: { Log: fn(), None: undefined } } },
);

export const Translated = {
	...Playground,
	args: {
		...Playground.args,
		dir: "rtl",
		lang: "ar",
		children: "الإجمالي",
		tip: "يشمل السعر الضرائب وتكاليف الشحن.",
	},
};
