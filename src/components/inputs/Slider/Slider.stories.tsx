import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import Field from "@/components/forms/Field";
import Panel from "@/components/layout/Panel";

import Slider from "./Slider";

export default { title: "Inputs/Slider", component: Slider };

const moneyIn = (lang: string) =>
	new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const scale = [0, 500, 1000];

export const Playground = example(
	"Slider",
	{ defaultValue: 250, min: 0, max: 1000, step: 10, hideValue: false, disabled: false },
	({ lang = "en", ...props }) => {
		const money = moneyIn(lang);
		return (
			<Panel dir={props.dir} lang={lang} style={{ maxInlineSize: "28rem" }}>
				<Field label={lang.startsWith("ar") ? "المبلغ كل شهر" : "Monthly goal"}>
					{(control) => (
						<Slider
							{...props}
							{...control}
							formatValue={props.formatValue ?? ((value) => money.format(value))}
							marks={scale.map((value) => ({ value, label: money.format(value) }))}
						/>
					)}
				</Field>
			</Panel>
		);
	},
	{ formatValue: choice("Plain", String), onValueChange: choice("Log", fn()) },
);

export const Translated = translated(Playground, { lang: "ar-EG" });
