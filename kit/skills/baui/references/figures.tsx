// Save it beside the report recipe. The numbers behind it: the days of a period, as many days before it, how both compare, and the table that saves them as a file.
import {
	csvHref,
	DataGrid,
	type DataGridColumn,
	Heading,
	Link,
	Panel,
	PanelHeader,
	type Period,
	periodDates,
} from "baui";
import { Download } from "lucide-react";

import { icon } from "./frame";

export const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });

export const today = "2026-12-14";
const oneDay = 86_400_000;

const products = [
	{ name: "Olive tree", group: "Trees", share: 0.24, price: 59 },
	{ name: "Lemon tree", group: "Trees", share: 0.17, price: 69 },
	{ name: "Monstera", group: "House plants", share: 0.19, price: 24 },
	{ name: "Boston fern", group: "House plants", share: 0.11, price: 18 },
	{ name: "Clay pot", group: "Pots and tools", share: 0.13, price: 22 },
	{ name: "Watering can", group: "Pots and tools", share: 0.07, price: 28 },
	{ name: "Dried flowers", group: "Dried flowers", share: 0.09, price: 25 },
];

/** Where the orders come from, as parts of all orders. */
export const sources = [
	{ label: "Website", share: 0.52 },
	{ label: "Instagram", share: 0.21 },
	{ label: "Market", share: 0.17 },
	{ label: "Phone", share: 0.1 },
];

const add = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

/** Made-up sales of the last 200 days. In your app, the server sends one row per day. */
const days = Array.from({ length: 200 }, (_, index) => {
	const date = new Date(Date.parse(today) - (199 - index) * oneDay);
	const weekday = date.getUTCDay();
	const busy = (weekday % 6 === 0 ? 15 : 9) + index / 40 + 3 * Math.sin(index * 1.7);
	// Whole orders and whole plants. Every total on the page adds up these, so all of them agree.
	const bySource = sources.map(({ share }, source) =>
		Math.round(busy * share + Math.sin(index * (source + 1.3)) / 3),
	);
	const byProduct = products.map(({ price, share }, product) =>
		Math.round((busy * share * (36 + index / 16)) / price + Math.sin(index * (product + 0.7)) / 3),
	);
	const orders = add(bySource);
	return {
		bySource,
		byProduct,
		date: date.toISOString().slice(0, 10),
		first: Math.round(orders * (0.42 - index / 1500)),
		// Parcels that came late, which happens rarely.
		late: index % 23 === 11 ? 2 + (index % 4) : 0,
		orders,
		sales: add(byProduct.map((sold, product) => sold * (products[product]?.price ?? 0))),
		weekday,
	};
});
export type Day = (typeof days)[number];

export const sum = (list: readonly Day[], read: (day: Day) => number) =>
	list.reduce((total, day) => total + read(day), 0);
export const salesOf = ({ sales }: Day) => sales;
export const ordersOf = ({ orders }: Day) => orders;

/** The days of a period, and as many right before it. */
export const spans = (period: Period) => {
	const { end, start } = periodDates(period, { now: today }) ?? { end: today, start: "2026-11-17" };
	const shown = days.filter(({ date }) => date >= start && date <= end);
	const first = days.findIndex(({ date }) => date === shown[0]?.date);
	return { before: days.slice(Math.max(0, first - shown.length), Math.max(0, first)), shown };
};
export type Spans = ReturnType<typeof spans>;

export const trendOf = (value: number, before: number) => {
	const change = Math.round((value / before - 1) * 100);
	const amount = `${String(Math.abs(change))}%`;
	if (change === 0) {
		return { direction: "flat" as const, label: "As much as in the days before", value: amount };
	}
	return change > 0
		? { direction: "up" as const, label: `Up ${amount} from the days before`, value: amount }
		: { direction: "down" as const, label: `Down ${amount} from the days before`, value: amount };
};

export const hours = {
	"08:00": 0.08,
	"10:00": 0.14,
	"12:00": 0.17,
	"14:00": 0.12,
	"16:00": 0.13,
	"18:00": 0.21,
	"20:00": 0.15,
};

export const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

interface Row {
	name: string;
	group: string;
	sold: number;
	sales: number;
}

// Defined outside the component, so the rows keep their order when the period changes.
const columns: DataGridColumn<Row>[] = [
	{ id: "name", header: "Product", value: ({ name }) => name, slot: "primary", rowHeader: true, sortable: true },
	{ id: "group", header: "Group", value: ({ group }) => group, slot: "secondary", sortable: true },
	{ id: "sold", header: "Sold", value: ({ sold }) => sold, align: "end", slot: "field", sortable: true },
	{
		id: "sales",
		header: "Sales",
		value: ({ sales }) => sales,
		cell: ({ sales }) => money.format(sales),
		firstDirection: "descending",
		slot: "amount",
		sortable: true,
	},
];

const labels = {
	pages: "Pages of products",
	previous: "Previous page",
	next: "Next page",
	range: (first: number, last: number, total: number | undefined) =>
		`${String(first)} to ${String(last)} of ${String(total)} products`,
};

export const Products = ({ shown }: Pick<Spans, "shown">) => {
	const rows = products.map(({ group, name, price }, index) => {
		const sold = sum(shown, ({ byProduct }) => byProduct[index] ?? 0);
		return { name, group, sold, sales: sold * price };
	});
	return (
		<Panel aria-labelledby="products-title">
			<PanelHeader>
				<Heading id="products-title">Products</Heading>
				<Link download="products.csv" href={csvHref({ columns, rows })} variant="quiet">
					{icon(Download)} Save as a file
				</Link>
			</PanelHeader>
			<DataGrid
				aria-labelledby="products-title"
				columns={columns}
				defaultSort={{ column: "sales", direction: "descending" }}
				labels={labels}
				rowId={({ name }) => name}
				rows={rows}
			/>
		</Panel>
	);
};
