import { example, translated } from "@stories/example";
import { choice } from "@stories/forms";

import Checkbox from "./Checkbox";

export default { title: "Forms/Checkbox", component: Checkbox };

export const Playground = example("Checkbox", { ...choice, label: "Email me a copy" }, (props) => (
	<Checkbox key={String(props.defaultChecked)} {...props} />
));

export const Translated = translated(Playground, { label: "أرسل إليّ نسخة من التقرير عبر البريد الإلكتروني" });
