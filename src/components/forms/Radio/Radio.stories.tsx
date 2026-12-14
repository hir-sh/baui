import { example, translated } from "@stories/example";
import { choice } from "@stories/forms";

import Stack from "@/components/layout/Stack";

import Radio from "./Radio";

export default { title: "Forms/Radio", component: Radio };

export const Playground = example("Radio", { ...choice, label: "Weekly", value: "weekly" }, (props) => (
	<Stack key={String(props.defaultChecked)} gap="sm">
		<Radio {...props} />
		<Radio label={props.lang === "ar" ? "شهريًا" : "Monthly"} name={props.name} value="monthly" />
	</Stack>
));

export const Translated = translated(Playground, { label: "تحديث أسبوعي للطلبات" });
