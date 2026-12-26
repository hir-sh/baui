import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";
import Panel from "@/components/layout/Panel";

import DatePicker from "./DatePicker";

export default { title: "Inputs/DatePicker", component: DatePicker };

const sunday = (date: string) => new Date(date).getUTCDay() === 0;

export const Playground = example(
	"DatePicker",
	{
		labels: { open: "Open calendar", previous: "Previous month", next: "Next month" },
		lang: "en-GB",
		defaultValue: "2027-01-14",
		min: "2027-01-05",
		max: "2027-03-31",
		weekStartsOn: 1,
		disabled: false,
		isDateDisabled: sunday,
	},
	(props) => {
		const arabic = props.lang.startsWith("ar");
		return (
			<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "26rem", minBlockSize: "34rem" }}>
				<Field
					help={arabic ? "لا نوصل يوم الأحد." : "No deliveries on Sundays."}
					label={arabic ? "يوم التوصيل" : "Delivery day"}
				>
					{(control) => <DatePicker {...props} {...control} />}
				</Field>
			</Panel>
		);
	},
	{ isDateDisabled: choice("Sundays", sunday), onValueChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, {
	lang: "ar-EG",
	labels: { open: "فتح التقويم", previous: "الشهر السابق", next: "الشهر التالي" },
});
