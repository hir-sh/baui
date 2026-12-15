import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Icon from "@/components/foundations/Icon";
import Cluster from "@/components/layout/Cluster";

import Tag from "./Tag";

export default { title: "Data/Tag", component: Tag };

export const Playground = example(
	"Tag",
	{ children: "Status: Paid", removeLabel: "Remove filter Status: Paid" },
	(props) => (
		<Cluster dir={props.dir} lang={props.lang}>
			<Tag {...props} />
			<Tag
				removeHref="?"
				removeLabel={props.lang === "ar" ? "إزالة فلتر هذا الأسبوع" : "Remove filter This week"}
			>
				{props.lang === "ar" ? "يُشحن هذا الأسبوع" : "Ships this week"}
			</Tag>
			<Tag tone="info">{props.lang === "ar" ? "٣ نتائج" : "3 results"}</Tag>
		</Cluster>
	),
	{
		// Report removals in the Actions panel, or show the control without a listener.
		onRemove: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
		icon: {
			control: "select",
			options: ["None", "Check"],
			mapping: {
				None: undefined,
				Check: (
					<Icon>
						<path d="m5 12 5 5 9-9" />
					</Icon>
				),
			},
		},
	},
);

export const Translated = translated(Playground, {
	children: "الحالة: مدفوع بالكامل عبر البطاقة",
	removeLabel: "إزالة فلتر الحالة",
});
