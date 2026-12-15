import { example } from "@stories/example";

import Panel from "@/components/layout/Panel";

import Progress from "./Progress";

export default { title: "Feedback/Progress", component: Progress };

export const Playground = example(
	"Progress",
	{ label: "Packing orders", lang: "en", max: 30, value: 18 },
	(props) => (
		<Panel dir={props.dir} lang={props.lang} style={{ maxInlineSize: "32rem" }}>
			<Progress {...props} />
		</Panel>
	),
	{ value: { control: "number" } },
);

export const Translated = {
	...Playground,
	args: { ...Playground.args, dir: "rtl", label: "تجهيز الطلبات للشحن", lang: "ar" },
};

/** Without a value the bar shows that work continues without a known amount. */
export const Indeterminate = {
	...Playground,
	args: { label: "Importing orders", valueLabel: "Waiting for the server" },
};

/** Format the reading as a count, or replace it with your own text. */
export const Formatted = {
	...Playground,
	args: {
		...Playground.args,
		formatOptions: { style: "unit", unit: "megabyte" },
		label: "Upload",
		max: 80,
		value: 12,
	},
};
