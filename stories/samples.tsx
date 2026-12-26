import * as Ui from "../src";

export const revenue = {
	label: "Revenue",
	value: "$24,860",
	tone: "lavender",
	trend: { direction: "up", value: "8.2%", label: "Up 8.2% this week" },
} as const;

export const metrics = (
	<>
		<Ui.Metric {...revenue} />
		<Ui.Metric label="Orders" tone="mint" value="324" />
		<Ui.Metric label="Customers" tone="peach" value="298" />
		<Ui.Metric label="Conversion rate" tone="blue" value="3.8%" />
	</>
);

export const group = { "aria-label": "Store metrics", compareLabel: "Compare all" };

export const bag = { detail: "74 sold", name: "City tote", image: "./bag.svg", price: "$49" };
export const products = (
	<>
		<Ui.Product {...bag} />
		<Ui.Product detail="62 sold" image={bag.image} name="Travel bag" price="$89" />
		<Ui.Product detail="28 sold" image={bag.image} name="Mini tote" price="$29" />
	</>
);

export const sales = {
	variant: "line",
	max: 6000,
	yTicks: ["$0", "$3k", "$6k"],
	peakIndex: 3,
	summary: "Revenue reached $24,860 this week and peaked on Thursday at $5,100.",
	caption: "Daily revenue in US dollars",
	columnLabel: "Day",
	valueLabel: "Revenue",
	detailsLabel: "View amounts",
	comparisonLabel: "Previous week",
	data: [
		{ label: "Mon", value: 2200, comparison: 1700 },
		{ label: "Tue", value: 3420, comparison: 3100 },
		{ label: "Wed", value: 2640, comparison: 3700 },
		{ label: "Thu", value: 5100, comparison: 2900 },
		{ label: "Fri", value: 3500, comparison: 4300 },
		{ label: "Sat", value: 3800, comparison: 3300 },
		{ label: "Sun", value: 4200, comparison: 3980 },
	],
} as const;

export const records = (
	<>
		<caption>Recent orders</caption>
		<thead>
			<tr>
				<th>Order</th>
				<th>Customer</th>
				<th>Status</th>
				<th>Amount</th>
			</tr>
		</thead>
		<tbody>
			{["Avery Lee", "Sam Rivera", "Kai Reed"].map((name, index) => (
				<tr key={name}>
					<td data-cell="id">#{1042 - index}</td>
					<td data-cell="primary">{name}</td>
					<td data-cell="status">
						<Ui.Badge tone={index === 0 ? "warning" : "success"}>
							{index === 0 ? "Pending" : "Delivered"}
						</Ui.Badge>
					</td>
					<td data-cell="amount">{bag.price}</td>
				</tr>
			))}
		</tbody>
	</>
);

/** The English words of a RichText, as in the example that people copy. */
export { labels } from "../kit/examples/writing";
