import { example, translated } from "@stories/example";

import Meter from "./Meter";

export default { title: "Data/Meter", component: Meter };

export const Playground = example(
	"Meter",
	{
		label: "Storage used",
		lang: "en",
		value: 82,
		min: 0,
		max: 100,
		low: 60,
		high: 90,
		optimum: 20,
		valueLabel: "82 of 100 GB",
	},
	(props) => (
		<div style={{ maxInlineSize: "32rem" }}>
			<Meter {...props} />
		</div>
	),
	{ value: { control: { type: "range", min: 0, max: 100 } } },
);

export const Translated = translated(Playground, { label: "المساحة المستخدمة", valueLabel: "٨٢ من ١٠٠ غيغابايت" });

/** Levels below low read as good here, the middle as poor and above high as very poor. */
export const Levels = {
	...Playground,
	render: (props: typeof Playground.args) => (
		<div style={{ display: "grid", gap: "1.5rem", maxInlineSize: "32rem" }}>
			{[20, 75, 96].map((value) => (
				<Meter
					key={value}
					{...props}
					formatOptions={{ style: "unit", unit: "gigabyte" }}
					value={value}
					valueLabel={undefined}
				/>
			))}
		</div>
	),
};
