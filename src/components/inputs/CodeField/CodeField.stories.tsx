import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";
import Panel from "@/components/layout/Panel";

import CodeField from "./CodeField";

export default { title: "Inputs/CodeField", component: CodeField };

const listener = choice("Log", fn());

export const Playground = example(
	"CodeField",
	{ length: 6, letters: false, defaultValue: "482", disabled: false },
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "26rem" }}>
			<Field label={props.lang === "ar" ? "الرمز من هاتفك" : "Code from your phone"}>
				{(control) => <CodeField {...props} {...control} />}
			</Field>
		</Panel>
	),
	{ onComplete: listener, onValueChange: listener },
);

export const Translated = translated(Playground, {});
