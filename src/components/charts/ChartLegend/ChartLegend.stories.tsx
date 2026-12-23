import * as ar from "@stories/arabic";
import { example, translated } from "@stories/example";

import ChartLegend from "./ChartLegend";

export default { title: "Charts/ChartLegend", component: ChartLegend };

const series = [
	{ key: "online", label: "Online store" },
	{ key: "shop", label: "Shops" },
	{ key: "market", label: "Marketplace" },
];

export const Playground = example("ChartLegend", { series, variant: "bar" }, (props) => <ChartLegend {...props} />);

export const Translated = translated(Playground, { series: ar.channels });

/** The samples of a chart with one series and its comparison. */
export const Comparison = {
	render: () => <ChartLegend comparisonLabel="Previous week" valueLabel="This week" />,
};
