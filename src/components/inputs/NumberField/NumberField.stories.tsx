import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";
import Panel from "@/components/layout/Panel";

import NumberField from "./NumberField";

export default { title: "Inputs/NumberField", component: NumberField };

export const Playground = example(
	"NumberField",
	{
		decreaseLabel: "Fewer guests",
		increaseLabel: "More guests",
		defaultValue: 2,
		min: 1,
		max: 8,
		step: 1,
		fullWidth: false,
		disabled: false,
	},
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "24rem" }}>
			<Field label={props.lang === "ar" ? "الضيوف" : "Guests"}>
				{(control) => <NumberField {...props} {...control} />}
			</Field>
		</Panel>
	),
	{ onValueChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, { decreaseLabel: "ضيوف أقل", increaseLabel: "ضيوف أكثر" });
