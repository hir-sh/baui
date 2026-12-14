import { example } from "@stories/example";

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
		<Panel aria-labelledby="order" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Cluster justify="between">
				<Heading id="order">{props.lang === "ar" ? "الطلب رقم ١٠٤٢" : "Order #1042"}</Heading>
				<Button id="delivery" popoverTarget={props.id} variant="secondary">
					{props.lang === "ar" ? "التوصيل" : "Delivery"}
				</Button>
			</Cluster>
			<Popover aria-labelledby="delivery" {...props} />
		</Panel>
	),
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
