import * as ar from "@stories/arabic";
import { choice, example, translated } from "@stories/example";

import Panel from "@/components/layout/Panel";

import Breakdown from "./Breakdown";

export default { title: "Charts/Breakdown", component: Breakdown };

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const currency = (value: number) => dollars.format(value);
const tenths = new Intl.NumberFormat("en-US", { style: "percent", minimumFractionDigits: 1 });

export const Playground = example(
	"Breakdown",
	{
		"aria-label": "Revenue by channel",
		formatValue: currency,
		items: [
			{ label: "Online store", value: 32210 },
			{ label: "Shops", value: 12690 },
			{ label: "Marketplace", value: 6296 },
		],
		lang: "en",
		total: "$51,196",
		variant: "bar",
	},
	(props) => (
		<Panel style={{ maxInlineSize: "32rem" }}>
			<Breakdown {...props} />
		</Panel>
	),
	{
		formatShare: choice("Tenths", (share: number) => tenths.format(share)),
		formatValue: choice("USD", currency),
	},
);

export const Translated = translated(Playground, { ...ar.breakdown });

export const Ring = { ...Playground, args: { ...Playground.args, variant: "ring" as const } };

export const RingTranslated = {
	...translated(Ring, { ...ar.breakdown }),
	name: "Ring translated",
};
