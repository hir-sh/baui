import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Heading from "@/components/foundations/Heading";
import Panel from "@/components/layout/Panel";
import Stack from "@/components/layout/Stack";

import Tree from "./Tree";

export default { title: "Navigation/Tree", component: Tree };

// Report choices and open items in the Actions panel, or leave the tree without listeners.
const action = { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } };
const listeners = { onValueChange: action, onExpandedChange: action };

export const Playground = example(
	"Tree",
	{
		"aria-label": "Product categories",
		defaultExpanded: ["bags"],
		defaultValue: "totes",
		items: [
			{
				id: "bags",
				label: "Bags",
				children: [
					{ id: "totes", label: "Totes" },
					{ id: "backpacks", label: "Backpacks" },
					{
						id: "travel",
						label: "Travel",
						children: [
							{ id: "duffels", label: "Duffels" },
							{ id: "suitcases", label: "Suitcases" },
						],
					},
				],
			},
			{ id: "wallets", label: "Wallets", children: [{ id: "cards", label: "Card holders" }] },
			{ id: "gift", label: "Gift cards", disabled: true },
		],
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "24rem" }}>
			<Stack>
				<Heading>{props.lang === "ar" ? "الفئات" : "Categories"}</Heading>
				<Tree {...props} />
			</Stack>
		</Panel>
	),
	listeners,
);

export const Translated = translated(Playground, {
	"aria-label": "فئات المنتجات",
	items: [
		{
			id: "bags",
			label: "الحقائب",
			children: [
				{ id: "totes", label: "حقائب التسوق" },
				{ id: "backpacks", label: "حقائب الظهر" },
				{
					id: "travel",
					label: "حقائب السفر",
					children: [
						{ id: "duffels", label: "حقائب الرياضة" },
						{ id: "suitcases", label: "حقائب السفر الكبيرة" },
					],
				},
			],
		},
		{ id: "wallets", label: "المحافظ", children: [{ id: "cards", label: "حافظات البطاقات" }] },
		{ id: "gift", label: "بطاقات الهدايا", disabled: true },
	],
});
