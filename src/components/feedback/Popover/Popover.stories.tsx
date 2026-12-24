import { example } from "@stories/example";
import { fn } from "storybook/test";

import Button from "@/components/actions/Button";
import Heading from "@/components/foundations/Heading";
import Cluster from "@/components/layout/Cluster";
import Panel from "@/components/layout/Panel";

import Popover from "./Popover";

export default { title: "Feedback/Popover", component: Popover };

export const Playground = example(
	"Popover",
	{ id: "tracking", children: "Your order left our warehouse today. Delivery is due on Friday.", popover: "auto" },
	(props) => (
		<Panel aria-labelledby="popover-order" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Cluster justify="between">
				<Heading id="popover-order">{props.lang === "ar" ? "الطلب رقم ١٠٤٢" : "Order #1042"}</Heading>
				<Button id="popover-delivery" popoverTarget={props.id} variant="secondary">
					{props.lang === "ar" ? "التوصيل" : "Delivery"}
				</Button>
			</Cluster>
			<Popover aria-labelledby="popover-delivery" {...props} />
		</Panel>
	),
	{
		// Report open and close in the Actions panel, or leave the popover without a listener.
		onOpenChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
	},
);

export const Translated = {
	...Playground,
	args: {
		...Playground.args,
		dir: "rtl",
		lang: "ar",
		children: "غادر طلبك مستودعنا اليوم. من المتوقع وصوله يوم الجمعة.",
	},
};
