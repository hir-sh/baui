import { example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Segmented from "./Segmented";

export default { title: "Forms/Segmented", component: Segmented };

const viewOptions = [
	{ value: "list", label: "List" },
	{ value: "grid", label: "Grid" },
];
const arabicViewOptions = [
	{ value: "list", label: "قائمة" },
	{ value: "grid", label: "شبكة" },
];

export const Playground = example(
	"Segmented",
	{ "aria-label": "View", defaultValue: "list", disabled: false, name: "view" },
	(props) => <Segmented options={props.lang === "ar" ? arabicViewOptions : viewOptions} {...props} />,
	{
		// The segments come from options, so each choice reaches onValueChange and shows in the Actions panel.
		onValueChange: { control: "select", options: ["Action", "None"], mapping: { Action: fn(), None: undefined } },
	},
);

export const Translated = translated(Playground, { "aria-label": "طريقة عرض الطلبات" });

export const Options = {
	...example(
		"Segmented",
		{
			"aria-label": "View",
			name: "view",
			defaultValue: "list",
			options: [
				{ value: "list", label: "List" },
				{ value: "grid", label: "Grid" },
				{ value: "map", label: "Map", disabled: true },
			],
		},
		(props) => <Segmented {...props} />,
	),
	name: "Options",
};
