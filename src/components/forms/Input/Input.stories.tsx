import { example, translated } from "@stories/example";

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
