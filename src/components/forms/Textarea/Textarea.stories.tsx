import { example, translated } from "@stories/example";

import Textarea from "./Textarea";

export default { title: "Forms/Textarea", component: Textarea };

export const Playground = example(
	"Textarea",
	{
		"aria-label": "Notes",
		placeholder: "Add a delivery note",
		rows: 3,
		disabled: false,
		maxLength: 250,
	},
	(props) => <Textarea {...props} />,
);

export const Translated = translated(Playground, {
	"aria-label": "ملاحظات التسليم",
	placeholder: "أضف تعليمات خاصة بتسليم الطلب",
});
