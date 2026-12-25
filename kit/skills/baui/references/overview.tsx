// Needs the frame recipe beside it. Overview: what needs doing first, then how it is going, then the latest records. A Bento of tiles in different sizes.
import {
	Avatar,
	Badge,
	Bento,
	BentoItem,
	Breakdown,
	Chart,
	Cluster,
	DataTable,
	Heading,
	Link,
	List,
	ListItem,
	Metric,
	Panel,
	PanelHeader,
	Sparkline,
	Stack,
	Tile,
} from "baui";
import { Plus } from "lucide-react";

import { Frame, icon } from "./frame";

const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const whole = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

const amounts = [410, 520, 480, 610, 890, 940, 450, 520, 610, 580, 720, 1040, 1120, 560];
const before = [380, 430, 460, 520, 760, 820, 410, 440, 500, 540, 610, 840, 900, 470];
const sales = amounts.map((value, index) => ({
	label: day.format(new Date(2026, 11, index + 1)),
	value,
	comparison: before[index] ?? 0,
}));

const orders = [
	{
		id: 2041,
		customer: "Jonas Weber",
		items: "Olive tree, clay pot",
		state: "To pack",
		tone: "warning",
		total: 84.5,
	},
	{ id: 2040, customer: "Aylin Kaya", items: "Three monsteras", state: "To pack", tone: "warning", total: 72 },
	{ id: 2039, customer: "Clara Moreau", items: "Dried flowers", state: "To pack", tone: "warning", total: 50 },
	{ id: 2038, customer: "Tom Okafor", items: "Fern, watering can", state: "Delivered", tone: "success", total: 46.9 },
	{ id: 2037, customer: "Nina Rossi", items: "Lemon tree", state: "Delivered", tone: "success", total: 119 },
] as const;

const Sales = () => (
	<Panel aria-labelledby="sales-title">
		<PanelHeader link={{ href: "#reports", children: "Report" }} subtitle="1 to 14 December">
			<Heading id="sales-title">Sales</Heading>
		</PanelHeader>
		<Metric
			label="Total"
			tone="neutral"
			trend={{ direction: "up", value: "17%", label: "Up 17% from the two weeks before" }}
			value={whole.format(9450)}
		/>
		<Chart
			caption="Sales each day in euros"
			columnLabel="Day"
			comparisonLabel="Two weeks before"
			data={sales}
			detailsLabel="Show every day"
			formatTick={(value) => whole.format(value)}
			formatValue={(value) => whole.format(value)}
			summary="Sales reached €9,450 in two weeks, up 17%. The best day was 13 December with €1,120."
			valueLabel="Sales"
			legend
		/>
	</Panel>
);

const Orders = () => (
	<Metric
		chart={<Sparkline label="Rising since 1 December" values={[8, 9, 8, 11, 14, 12, 16]} />}
		label="Orders"
		tone="peach"
		trend={{ direction: "up", value: "12%", label: "Up 12% from the two weeks before" }}
		value="162"
	/>
);

/** A number beside taller tiles needs its line. Without one the tile stands half empty. */
const Customers = () => (
	<Metric
		chart={<Sparkline label="Rising slowly" values={[9, 10, 9, 11, 10, 12, 12]} />}
		label="Customers"
		tone="neutral"
		trend={{ direction: "up", value: "9%", label: "Up 9% from the two weeks before" }}
		value="148"
	/>
);

const Conversion = () => (
	<Metric
		chart={<Sparkline label="Nearly level" values={[3.6, 3.5, 3.6, 3.4, 3.5, 3.4, 3.4]} />}
		label="Visits that buy"
		tone="neutral"
		trend={{ direction: "down", value: "0.2 points", label: "0.2 points fewer than before" }}
		value="3.4%"
	/>
);

const Questions = () => (
	<Panel aria-labelledby="questions-title" tone="lavender">
		<PanelHeader>
			<Heading id="questions-title">Waiting for an answer</Heading>
		</PanelHeader>
		<List variant="divided">
			<ListItem
				description="One pot arrived broken. Can you send me a new one before Christmas?"
				href="#inbox/aylin"
				media={<Avatar alt="" name="Aylin Kaya" tone="pink" />}
				title="Aylin Kaya"
			/>
			<ListItem
				description="Can the olive tree stay outside in winter? Our balcony faces south."
				href="#inbox/jonas"
				media={<Avatar alt="" name="Jonas Weber" tone="mint" />}
				title="Jonas Weber"
			/>
		</List>
	</Panel>
);

const Best = () => (
	<Panel aria-labelledby="best-title">
		<PanelHeader>
			<Heading id="best-title">Best sellers</Heading>
		</PanelHeader>
		<Breakdown
			aria-labelledby="best-title"
			items={[
				{ label: "Olive tree", value: 46 },
				{ label: "Clay pot", value: 38 },
				{ label: "Monstera", value: 31 },
				{ label: "Fern", value: 19 },
			]}
			variant="ranked"
		/>
	</Panel>
);

const Sources = () => (
	<Panel aria-labelledby="sources-title">
		<PanelHeader>
			<Heading id="sources-title">Where orders come from</Heading>
		</PanelHeader>
		<Breakdown
			aria-labelledby="sources-title"
			items={[
				{ label: "Online shop", value: 98 },
				{ label: "Market stall", value: 41 },
				{ label: "Instagram", value: 23 },
			]}
			total="162"
			variant="ring"
		/>
	</Panel>
);

const Latest = () => (
	<Panel aria-labelledby="latest-title">
		<PanelHeader link={{ href: "#orders", children: "All orders" }}>
			<Heading id="latest-title">Latest orders</Heading>
		</PanelHeader>
		<DataTable aria-labelledby="latest-title" compact>
			<thead>
				<tr>
					<th scope="col">Customer</th>
					<th scope="col">Items</th>
					<th scope="col">Status</th>
					<th scope="col">Total</th>
				</tr>
			</thead>
			<tbody>
				{orders.map(({ customer, id, items, state, tone, total }) => (
					<tr key={id}>
						<th data-cell="primary" scope="row">
							<Link href={`#orders/${String(id)}`}>{customer}</Link>
						</th>
						<td data-cell="secondary">{items}</td>
						<td data-cell="status">
							<Badge tone={tone}>{state}</Badge>
						</td>
						<td data-cell="amount">{money.format(total)}</td>
					</tr>
				))}
			</tbody>
		</DataTable>
	</Panel>
);

export const Overview = () => (
	<Frame page="home">
		<Stack>
			<Cluster justify="between">
				<Heading level={1}>Good morning, Maya</Heading>
				<Link href="#new-order" variant="secondary">
					{icon(Plus)} New order
				</Link>
			</Cluster>
			<Bento>
				<BentoItem columns={4}>
					<Tile
						description="For Jonas, Aylin and Clara"
						title="The courier comes at 16:00"
						tone="mint"
						value="3 orders to pack"
					>
						<Link href="#orders" variant="primary">
							Start packing
						</Link>
					</Tile>
				</BentoItem>
				<BentoItem columns={8} rows={2}>
					<Sales />
				</BentoItem>
				<BentoItem columns={4}>
					<Orders />
				</BentoItem>
				<BentoItem columns={3} narrow="half">
					<Customers />
				</BentoItem>
				<BentoItem columns={3} narrow="half">
					<Conversion />
				</BentoItem>
				<BentoItem columns={6}>
					<Questions />
				</BentoItem>
				<BentoItem columns={6}>
					<Best />
				</BentoItem>
				<BentoItem columns={6}>
					<Sources />
				</BentoItem>
				<BentoItem columns={12}>
					<Latest />
				</BentoItem>
			</Bento>
		</Stack>
	</Frame>
);
