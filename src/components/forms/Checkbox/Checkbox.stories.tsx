import { example, translated } from "@stories/example";
import { choice } from "@stories/forms";
import { type ComponentProps, useState } from "react";

import FieldGroup from "@/components/forms/FieldGroup";
import Stack from "@/components/layout/Stack";

import Checkbox from "./Checkbox";

export default { title: "Forms/Checkbox", component: Checkbox };

const columns = {
	en: { legend: "Columns to export", all: "All columns", items: ["Order number", "Customer", "Amount"] },
	ar: { legend: "الأعمدة المراد تصديرها", all: "كل الأعمدة", items: ["رقم الطلب", "العميل", "المبلغ"] },
};

/** A parent checkbox shows a mixed state while only some columns are checked. */
const Columns = ({ lang }: { lang: string | undefined }) => {
	const copy = lang === "ar" ? columns.ar : columns.en;
	const [checked, setChecked] = useState([true, true, false]);
	const count = checked.filter(Boolean).length;
	return (
		<FieldGroup label={copy.legend}>
			<Checkbox
				checked={count === checked.length}
				indeterminate={count > 0 && count < checked.length}
				label={copy.all}
				onChange={({ target }) => {
					setChecked(checked.map(() => target.checked));
				}}
			/>
			<Stack gap="none" style={{ paddingInlineStart: "min(1.875rem, 10vw)" }}>
				{copy.items.map((label, index) => (
					<Checkbox
						key={label}
						checked={checked[index]}
						label={label}
						name="columns"
						value={String(index)}
						onChange={({ target }) => {
							setChecked(checked.map((value, item) => (item === index ? target.checked : value)));
						}}
					/>
				))}
			</Stack>
		</FieldGroup>
	);
};

const render = (props: ComponentProps<typeof Checkbox>) => (
	<Stack gap="md" style={{ maxInlineSize: "30rem" }}>
		<Columns lang={props.lang} />
		<Checkbox key={String(props.defaultChecked)} {...props} />
	</Stack>
);

export const Playground = example(
	"Checkbox",
	{
		...choice,
		label: "Email me a copy",
		description: "We send the file to the address on your account.",
		indeterminate: false,
	},
	render,
);

export const Translated = translated(Playground, {
	label: "أرسل إليّ نسخة من التقرير عبر البريد الإلكتروني",
	description: "نرسل الملف إلى عنوان البريد الإلكتروني المسجل في حسابك.",
});

export const Invalid = example(
	"Checkbox",
	{
		name: "terms",
		label: "I confirm the export contains no personal data",
		error: "Confirm this before you export.",
		required: true,
	},
	render,
);
