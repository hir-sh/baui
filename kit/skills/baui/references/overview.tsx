// Overview: context, key numbers, one explanation, then the records. Forma's store dashboard.
import {
	Badge,
	Chart,
	Cluster,
	Dashboard,
	DataTable,
	Heading,
	Icon,
	IconButton,
	Link,
	Metric,
	MetricGrid,
	Navbar,
	NavbarLink,
	Panel,
	PanelHeader,
	Select,
	Shell,
	Stack,
	Text,
	Theme,
} from "baui";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const short = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", notation: "compact" });

const metrics = [
	{ label: "Total revenue", value: "$51,196", tone: "lavender", change: "26.9%", direction: "up" },
	{ label: "Total orders", value: "345", tone: "mint", change: "12.4%", direction: "up" },
	{ label: "Customers", value: "286", tone: "peach", change: "8.7%", direction: "up" },
	{ label: "Conversion rate", value: "3.64%", tone: "blue", change: "2.1%", direction: "down" },
] as const;

const daily = [2050, 2840, 2430, 3740, 3200, 4120, 2930, 3100, 4230, 3680, 5240, 4150, 4550, 4936];
const previous = [1510, 1870, 1940, 2620, 2540, 2900, 3650, 2450, 3280, 3960, 2940, 3510, 3370, 3800];
const revenue = daily.map((value, index) => ({
	label: `Dec ${String(index + 1)}`,
	value,
	comparison: previous[index] ?? 0,
	...(index % 3 === 0 ? { tick: "major" as const } : {}),
}));

const products = [
	{ name: "AirPods Max", sold: 32, total: 14368 },
	{ name: "Court Shoes", sold: 76, total: 9044 },
	{ name: "Apple Watch", sold: 28, total: 7812 },
	{ name: "Day Backpack", sold: 84, total: 6636 },
];

const tones = { Delivered: "success", Pending: "warning", Shipped: "info" } as const;

const orders = [
	{ id: 1048, customer: "Sofia Ellis", product: "AirPods Max", date: "2026-12-14", status: "Delivered", amount: 449 },
	{ id: 1047, customer: "James Wilson", product: "Court Shoes", date: "2026-12-14", status: "Pending", amount: 119 },
	{ id: 1046, customer: "Maya Bennett", product: "Day Backpack", date: "2026-12-13", status: "Shipped", amount: 79 },
	{ id: 1045, customer: "Noah Taylor", product: "Apple Watch", date: "2026-12-13", status: "Delivered", amount: 279 },
] as const;

const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const Header = () => (
	<header>
		<Cluster justify="between">
			<Text size="lg">
				<strong>Northwind</strong>
			</Text>
			<Navbar aria-label="Store">
				<NavbarLink href="#overview" active>
					Overview
				</NavbarLink>
				<NavbarLink href="#orders">Orders</NavbarLink>
				<NavbarLink href="#products">Products</NavbarLink>
			</Navbar>
			<IconButton aria-label="Account" variant="quiet">
				<Icon>
					<circle cx="12" cy="8" r="4" />
					<path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
				</Icon>
			</IconButton>
		</Cluster>
	</header>
);

const Metrics = () => (
	<MetricGrid aria-label="This month compared to last month" compareLabel="Compare all">
		{metrics.map(({ change, direction, label, tone, value }) => (
			<Metric
				key={label}
				label={label}
				tone={tone}
				trend={{
					direction,
					value: change,
					label: `${direction === "up" ? "Up" : "Down"} ${change} from last month`,
				}}
				value={value}
			/>
		))}
	</MetricGrid>
);

const Revenue = () => (
	<Panel aria-labelledby="revenue-title">
		<PanelHeader>
			<Heading id="revenue-title">Revenue</Heading>
		</PanelHeader>
		<Chart
			caption="Daily revenue in US dollars"
			columnLabel="Day"
			comparisonLabel="Previous period"
			data={revenue}
			detailsLabel="View daily amounts"
			formatTick={(value) => short.format(value)}
			formatValue={(value) => money.format(value)}
			peakIndex={10}
			summary="Revenue reached $51,196 from Dec 1 to 14, up 26.9%. It peaked on Dec 11 at $5,240."
			valueLabel="Revenue"
			legend
		/>
	</Panel>
);

const TopProducts = () => (
	<Panel aria-labelledby="products-title">
		<PanelHeader>
			<Heading id="products-title">Top products</Heading>
			<Link aria-label="View all products" href="#products" variant="quiet">
				View all
			</Link>
		</PanelHeader>
		<DataTable aria-label="Best-selling products this month">
			<tbody>
				{products.map(({ name, sold, total }) => (
					<tr key={name}>
						<th scope="row">
							{name}
							<br />
							<Text tone="muted">{sold} units sold</Text>
						</th>
						<td>
							<Text tabular>{money.format(total)}</Text>
						</td>
					</tr>
				))}
			</tbody>
		</DataTable>
	</Panel>
);

const RecentOrders = () => (
	<Panel aria-labelledby="orders-title" fullWidth>
		<PanelHeader>
			<Heading id="orders-title">Recent orders</Heading>
			<Link aria-label="View all orders" href="#orders" variant="quiet">
				View all
			</Link>
		</PanelHeader>
		<DataTable aria-label="Recent orders, newest first" compact>
			<thead>
				<tr>
					<th scope="col">Order</th>
					<th scope="col">Customer</th>
					<th scope="col">Product</th>
					<th data-cell="date" scope="col">
						Date
					</th>
					<th scope="col">Status</th>
					<th scope="col">Amount</th>
				</tr>
			</thead>
			<tbody>
				{orders.map(({ amount, customer, date, id, product, status }) => (
					<tr key={id}>
						<th data-cell="id" scope="row">
							#{id}
						</th>
						<td data-cell="primary">{customer}</td>
						<td data-cell="secondary">{product}</td>
						<td data-cell="date">
							<time dateTime={date}>{day.format(new Date(`${date}T12:00`))}</time>
						</td>
						<td data-cell="status">
							<Badge tone={tones[status]}>{status}</Badge>
						</td>
						<td data-cell="amount">{money.format(amount)}</td>
					</tr>
				))}
			</tbody>
		</DataTable>
	</Panel>
);

export const Overview = () => (
	<Theme className="app" lang="en">
		<Shell>
			<Header />
			<main id="overview">
				<Stack>
					<Cluster justify="between">
						<Heading level={1}>Store overview</Heading>
						<Cluster>
							<Select
								aria-label="Reporting period"
								defaultValue="month"
								icon={
									<Icon>
										<rect height="16" rx="4" width="18" x="3" y="5" />
										<path d="M8 3v4m8-4v4M3 10h18" />
									</Icon>
								}
								variant="period"
							>
								<option value="month">Dec 1 – 14, 2026</option>
								<option value="quarter">Oct 1 – Dec 14, 2026</option>
							</Select>
							<Link download="revenue.csv" href="/revenue.csv" variant="primary">
								Export
							</Link>
						</Cluster>
					</Cluster>
					<Dashboard>
						<Metrics />
						<Revenue />
						<TopProducts />
						<RecentOrders />
					</Dashboard>
				</Stack>
			</main>
		</Shell>
	</Theme>
);
