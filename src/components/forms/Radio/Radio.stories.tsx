import { example, translated } from "@stories/example";
import { choice } from "@stories/forms";

import FieldGroup from "@/components/forms/FieldGroup";

import Radio from "./Radio";

export default { title: "Forms/Radio", component: Radio };

export const Playground = example("Radio", { ...choice, label: "Weekly", value: "weekly" }, (props) => (
	<FieldGroup key={String(props.defaultChecked)} label={props.lang === "ar" ? "إرسال التقرير" : "Send the report"}>
		<Radio {...props} />
		<Radio label={props.lang === "ar" ? "شهريًا" : "Monthly"} name={props.name} value="monthly" />
	</FieldGroup>
));

export const Translated = translated(Playground, { label: "تحديث أسبوعي للطلبات" });
