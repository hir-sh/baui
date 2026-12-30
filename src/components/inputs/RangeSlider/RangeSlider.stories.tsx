import { choice, example, translated } from "@stories/example";
import { fn } from "storybook/test";

import FieldGroup from "@/components/forms/FieldGroup";
import Panel from "@/components/layout/Panel";

import RangeSlider from "./RangeSlider";

export default { title: "Inputs/RangeSlider", component: RangeSlider };

const moneyIn = (lang: string) =>
	new Intl.NumberFormat(lang, { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

const words = (from: string, to: string) => `${from} up to ${to}`;

export const Playground = example(
	"RangeSlider",
	{
		labels: ["Lowest price", "Highest price"],
		defaultValue: [800, 1600],
		min: 0,
		max: 3000,
		step: 50,
		distribution: [2, 5, 9, 14, 22, 31, 38, 33, 24, 19, 12, 8, 6, 3, 2, 1],
		hideValue: false,
		keepLength: false,
		disabled: false,
	},
	({ lang = "en", ...props }) => {
		const money = moneyIn(lang);
		const arabic = lang.startsWith("ar");
		return (
			<Panel dir={props.dir} lang={lang} style={{ maxInlineSize: "28rem" }}>
				<FieldGroup label={arabic ? "السعر كل شهر" : "Price per month"}>
					<RangeSlider
						{...props}
						formatValue={props.formatValue ?? ((value) => money.format(value))}
						marks={[
							{ value: 0, label: money.format(0) },
							{
								value: 3000,
								label: arabic ? `${money.format(3000)} أو أكثر` : `${money.format(3000)} or more`,
							},
						]}
					/>
				</FieldGroup>
			</Panel>
		);
	},
	{ formatValue: choice("Plain", String), onValueChange: choice("Log", fn()), formatRange: choice("Words", words) },
);

export const Translated = translated(Playground, { lang: "ar-EG", labels: ["أقل سعر", "أعلى سعر"] });
