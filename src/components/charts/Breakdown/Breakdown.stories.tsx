import * as ar from "@stories/arabic";
import { choice, example, translated } from "@stories/example";
import { picture } from "@stories/shop/data/products";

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

const products = [
	{ image: "lounge-chair", label: "Nook lounge chair", value: 12210 },
	{ image: "table-lamp", label: "Pleat table lamp", value: 8940 },
	{ image: "cushion", label: "Loft cushion", value: 7485 },
	{ image: "vase", label: "Lune vase", value: 3120 },
	{ image: "mug", label: "Morning mug", value: 940 },
];
const pictured = products.map(({ image, ...item }) => ({
	...item,
	media: <img alt="" src={picture(image)} />,
}));

/** The best of many, sorted from high to low, with a picture where it helps to find an item. */
export const Ranked = {
	...Playground,
	args: {
		...Playground.args,
		"aria-label": "Best products",
		items: pictured,
		total: undefined,
		variant: "ranked" as const,
	},
};

export const RankedTranslated = {
	...translated(Ranked, {
		...ar.ranking,
		items: pictured.map((item, index) => ({ ...item, label: ar.ranking.labels[index] ?? item.label })),
	}),
	name: "Ranked translated",
};

/** Countries need no picture. One gray bar sums up the rest. */
export const RankedCountries = {
	...Playground,
	args: {
		...Playground.args,
		"aria-label": "Orders by country",
		formatValue: String,
		items: [
			{ label: "Germany", value: 412 },
			{ label: "France", value: 268 },
			{ label: "United Kingdom", value: 191 },
			{ label: "Netherlands", value: 96 },
			{ label: "Austria", value: 58 },
			{ label: "Spain", value: 37 },
			{ label: "Other", tone: "gray" as const, value: 124 },
		],
		total: undefined,
		variant: "ranked" as const,
	},
};
