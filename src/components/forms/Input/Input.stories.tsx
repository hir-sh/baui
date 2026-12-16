import { example, translated } from "@stories/example";

import Icon from "@/components/foundations/Icon";

import Input from "./Input";

export default { title: "Forms/Input", component: Input };

export const Playground = example(
	"Input",
	{
		"aria-label": "Find an order",
		type: "search",
		placeholder: "Order number",
		disabled: false,
		required: false,
	},
	(props) => <Input {...props} value={props.type?.toLowerCase() === "file" ? undefined : props.value} />,
	{ type: { control: "text" } },
);

export const Translated = translated(Playground, { "aria-label": "البحث عن طلب", placeholder: "أدخل رقم الطلب للبحث" });

const glass = (
	<Icon>
		<circle cx="11" cy="11" r="6" />
		<path d="m20 20-4.5-4.5" />
	</Icon>
);

export const Search = {
	...Playground,
	name: "Search",
	args: {
		...Playground.args,
		"aria-label": "Search orders",
		placeholder: "Search orders",
		start: glass,
		end: <kbd>⌘K</kbd>,
	},
};
