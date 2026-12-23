import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";

import Suggestions from "./Suggestions";

export default { title: "Forms/Suggestions", component: Suggestions };

const cities = (count: number) => (count === 1 ? "1 city" : `${String(count)} cities`);
const logChoice = fn();

export const Playground = example(
	"Suggestions",
	{
		emptyLabel: "No matching city. You can still enter it.",
		loading: false,
		loadingLabel: "Loading cities…",
		name: "city",
		onOptionSelect: logChoice,
		resultsLabel: cities,
		options: [
			{ value: "Freiburg" },
			{
				label: "Same name",
				options: [
					{ value: "Frankfurt am Main", description: "Hesse" },
					{ value: "Frankfurt (Oder)", description: "Brandenburg" },
				],
			},
			{ value: "Hamburg", description: "No delivery this week", disabled: true },
		],
		type: "search",
	},
	({ id, ...props }) => (
		<Field
			dir={props.dir}
			help={props.lang === "ar" ? "اختر مدينة أو أدخل اسمًا آخر." : "Choose a suggestion or enter another city."}
			label={props.lang === "ar" ? "مدينة التسليم" : "Delivery city"}
			lang={props.lang}
			{...(id === undefined ? {} : { controlId: id })}
		>
			{(control) => <Suggestions {...control} {...props} />}
		</Field>
	),
	{
		onOptionSelect: choice("Log the choice", logChoice),
		resultsLabel: choice("Count cities", cities),
	},
);

export const Translated = translated(Playground, {
	emptyLabel: "لا توجد مدينة مطابقة. ما زال بإمكانك إدخالها.",
	loadingLabel: "جارٍ تحميل المدن…",
	options: [
		{ value: "القاهرة" },
		{
			label: "أسماء متشابهة",
			options: [
				{ value: "الإسكندرية", description: "على البحر المتوسط" },
				{ value: "الإسماعيلية", description: "على قناة السويس" },
			],
		},
		{ value: "أسوان", description: "لا يوجد توصيل هذا الأسبوع", disabled: true },
	],
	placeholder: "ابحث عن مدينة التسليم",
	resultsLabel: (count: number) => `عدد المدن: ${String(count)}`,
});
