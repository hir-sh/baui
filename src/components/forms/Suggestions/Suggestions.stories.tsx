import { example, translated } from "@stories/example";

import Field from "@/components/forms/Field";

import Suggestions from "./Suggestions";

export default { title: "Forms/Suggestions", component: Suggestions };

export const Playground = example(
	"Suggestions",
	{ name: "city", type: "search", options: [{ value: "Freiburg" }, { value: "Frankfurt" }, { value: "Hamburg" }] },
	({ id, ...props }) => (
		<Field
			help={props.lang === "ar" ? "اختر مدينة أو أدخل اسمًا آخر." : "Choose a suggestion or enter another city."}
			label={props.lang === "ar" ? "مدينة التسليم" : "Delivery city"}
			{...(id === undefined ? {} : { controlId: id })}
		>
			{(control) => <Suggestions {...control} {...props} />}
		</Field>
	),
);

export const Translated = translated(Playground, {
	placeholder: "ابحث عن مدينة التسليم",
	options: [{ value: "الإسكندرية" }, { value: "القاهرة" }],
});
