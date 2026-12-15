import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import PanelHeader from "@/components/layout/PanelHeader";

import Tabs from "./Tabs";

export default { title: "Navigation/Tabs", component: Tabs };

export const Playground = example(
	"Tabs",
	{
		"aria-label": "Order #1042",
		activation: "automatic",
		items: [
			{ id: "items", label: "Items", panel: "Two city totes and one travel bag, $187 in total." },
			{
				id: "shipping",
				label: "Shipping",
				panel: "Leaves our warehouse on Thursday. Delivery is due on Friday.",
			},
			{ id: "history", label: "History", panel: "Paid on December 12. Packed on December 13." },
			{ id: "returns", label: "Returns", panel: "Returns open after delivery.", disabled: true },
		],
	},
	(props) => (
		<Panel aria-labelledby="order-title" dir={props.dir} lang={props.lang} style={{ maxInlineSize: "36rem" }}>
			<PanelHeader>
				<Heading id="order-title">{props.lang === "ar" ? "الطلب رقم ١٠٤٢" : "Order #1042"}</Heading>
			</PanelHeader>
			<Tabs {...props} />
		</Panel>
	),
	{
		// Report choices in the Actions panel, or leave the tab set without a listener.
		onValueChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
	},
);

export const Translated = translated(Playground, {
	"aria-label": "الطلب رقم ١٠٤٢",
	items: [
		{ id: "items", label: "المنتجات المطلوبة", panel: "حقيبتان للمدينة وحقيبة سفر واحدة، بإجمالي ١٨٧ دولارًا." },
		{ id: "shipping", label: "الشحن والتوصيل", panel: "يغادر الطلب مستودعنا يوم الخميس ويصل يوم الجمعة." },
		{ id: "history", label: "سجل الطلب", panel: "تم الدفع في ١٢ ديسمبر وتم التغليف في ١٣ ديسمبر." },
		{ id: "returns", label: "المرتجعات", panel: "يمكن الإرجاع بعد التوصيل.", disabled: true },
	],
});
