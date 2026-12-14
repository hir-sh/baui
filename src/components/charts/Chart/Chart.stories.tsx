import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";
import { sales } from "@stories/samples";

import Panel from "@/components/layout/Panel";

import Chart from "./Chart";

export default { title: "Charts/Chart", component: Chart };

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const currency = (value: number) => dollars.format(value);
export const Playground = example(
	"Chart",
	{ ...sales, overview: false, formatValue: currency, legend: true },
	(props) => (
		<Panel>
			<Chart {...props} />
		</Panel>
	),
	{
		formatValue: { control: "select", options: ["USD", "Number"], mapping: { USD: currency, Number: String } },
		max: { control: { type: "number", min: 1 } },
	},
);

export const Translated = translated(Playground, { ...ar.chart });
