import * as ar from "@stories/arabic";
import { choice, example, translated } from "@stories/example";
import { orderHours } from "@stories/hours";

import Panel from "@/components/layout/Panel";

import Heatmap from "./Heatmap";

export default { title: "Charts/Heatmap", component: Heatmap };

const count = new Intl.NumberFormat("en-US");
const number = (value: number) => count.format(value);
const week = orderHours("en-US");

export const Playground = example(
	"Heatmap",
	{
		...week,
		caption: "Orders by weekday and hour",
		columnLabel: "Hour",
		detailsLabel: "View amounts",
		formatValue: number,
		missingLabel: "Closed",
		summary: "Most orders come in on Saturday and Sunday around 7 PM.",
		valueLabel: "Orders",
	},
	(props) => (
		<Panel>
			<Heatmap {...props} />
		</Panel>
	),
	{ formatValue: choice("Number", number) },
);

export const Translated = translated(Playground, { ...ar.heatmap });

/** Hours without an amount stay hollow, so they do not look like hours without orders. */
export const MissingValues = {
	...Playground,
	args: {
		...Playground.args,
		data: week.data.map(({ values, ...day }, index) => ({
			...day,
			values: values.map((value, hour) => (hour < 8 || hour > 20 || index === 6 ? null : value)),
		})),
		summary: "Most orders come in on Saturday around 7 PM. The shop is closed at night and on Sunday.",
	},
};
