import { example, translated } from "@stories/example";
import { choice } from "@stories/forms";

import Switch from "./Switch";

export default { title: "Forms/Switch", component: Switch };

export const Playground = example("Switch", { ...choice, label: "Weekly report" }, (props) => (
	<Switch key={String(props.defaultChecked)} {...props} />
));

export const Translated = translated(Playground, { label: "إرسال تقرير المبيعات الأسبوعي عبر البريد الإلكتروني" });
