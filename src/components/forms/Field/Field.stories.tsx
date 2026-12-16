import { example, translated } from "@stories/example";
import { type ComponentProps } from "react";

import Input from "@/components/forms/Input";
import Textarea from "@/components/forms/Textarea";

import Field from "./Field";

export default { title: "Forms/Field", component: Field };

type Control = ComponentProps<typeof Field>["children"];
const singleLine: Control = (control) => <Input {...control} />;
const multiLine: Control = (control) => <Textarea {...control} />;
export const Playground = example(
	"Field",
	{
		label: "Report name",
		help: "Use a short name.",
		error: "",
		required: false,
		children: singleLine,
	},
	(props) => <Field {...props} />,
	{
		children: {
			control: "select",
			options: ["Input", "Textarea"],
			mapping: { Input: singleLine, Textarea: multiLine },
		},
	},
);

export const Translated = translated(Playground, {
	label: "اسم تقرير المبيعات",
	help: "استخدم اسمًا قصيرًا يسهل تذكره.",
});

export const Required = { ...Playground, name: "Required", args: { ...Playground.args, required: true } };
