// Needs the frame recipe beside it. Records: a search and few filters above one grid that sorts and pages, a written status and an empty state.
import {
	Avatar,
	Badge,
	Button,
	Cluster,
	DataGrid,
	type DataGridColumn,
	EmptyState,
	FilterBar,
	Heading,
	Input,
	Link,
	Panel,
	Select,
	Stack,
	Text,
} from "baui";
import { Download, Search } from "lucide-react";
import { useState } from "react";

import { Frame, icon } from "./frame";

const money = new Intl.NumberFormat("en-IE", { style: "currency", currency: "EUR" });
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });

const kinds = { regular: { label: "Regular", tone: "success" }, new: { label: "New", tone: "info" } } as const;
type Kind = keyof typeof kinds;

interface Customer {
	name: string;
	town: string;
	kind: Kind;
	orders: number;
	spent: number;
	/** The last order as an ISO date, which sorts like a date. */
	last: string;
}

const customers: Customer[] = [
	{ name: "Jonas Weber", town: "Leipzig", kind: "regular", orders: 14, spent: 1184.5, last: "2026-12-14" },
	{ name: "Aylin Kaya", town: "Köln", kind: "regular", orders: 9, spent: 612, last: "2026-12-14" },
	{ name: "Clara Moreau", town: "Lyon", kind: "new", orders: 1, spent: 50, last: "2026-12-14" },
	{ name: "Tom Okafor", town: "Bristol", kind: "new", orders: 2, spent: 93.8, last: "2026-12-12" },
	{ name: "Nina Rossi", town: "Turin", kind: "regular", orders: 21, spent: 2310, last: "2026-12-11" },
	{ name: "Lars Holm", town: "Aarhus", kind: "regular", orders: 6, spent: 402.4, last: "2026-12-09" },
	{ name: "Iris Vega", town: "Sevilla", kind: "new", orders: 1, spent: 119, last: "2026-12-08" },
	{ name: "Ben Fowler", town: "York", kind: "regular", orders: 11, spent: 870.2, last: "2026-12-05" },
];

// Defined outside the component, so the rows keep their order while people type.
const columns: DataGridColumn<Customer>[] = [
	{
		id: "name",
		header: "Customer",
		value: ({ name }) => name,
		cell: ({ name }) => (
			<>
				<Avatar alt="" name={name} />
				<Link href={`#customers/${name.toLowerCase().replace(" ", "-")}`}>{name}</Link>
			</>
		),
		slot: "primary",
		rowHeader: true,
		sortable: true,
	},
	{ id: "town", header: "Town", value: ({ town }) => town, slot: "secondary", sortable: true },
	{
		id: "kind",
		header: "Kind",
		cell: ({ kind }) => <Badge tone={kinds[kind].tone}>{kinds[kind].label}</Badge>,
		slot: "status",
	},
	{ id: "orders", header: "Orders", value: ({ orders }) => orders, align: "end", slot: "field", sortable: true },
	{
		id: "last",
		header: "Last order",
		value: ({ last }) => last,
		cell: ({ last }) => <time dateTime={last}>{day.format(new Date(`${last}T12:00`))}</time>,
		firstDirection: "descending",
		slot: "date",
		sortable: true,
	},
	{
		id: "spent",
		header: "Spent",
		value: ({ spent }) => spent,
		cell: ({ spent }) => money.format(spent),
		firstDirection: "descending",
		slot: "amount",
		sortable: true,
	},
];

const labels = {
	pages: "Pages of customers",
	previous: "Previous page",
	next: "Next page",
	range: (first: number, last: number, total: number | undefined) =>
		`${String(first)} to ${String(last)} of ${String(total)} customers`,
};

// "Export" saves the rows that the filters leave. A server sends large tables.
const table = (rows: readonly Customer[]) => {
	const lines = rows.map(({ kind, last, name, orders, spent, town }) =>
		[name, town, kind, orders, last, spent].join(","),
	);
	return `data:text/csv;charset=utf-8,${encodeURIComponent(["Name,Town,Kind,Orders,Last order,Spent", ...lines].join("\n"))}`;
};

interface FilterProps {
	kind: string;
	query: string;
	onKind: (kind: string) => void;
	onQuery: (query: string) => void;
}

const Filters = ({ kind, onKind, onQuery, query }: FilterProps) => (
	<FilterBar aria-label="Find customers">
		<Input
			aria-label="Search customers"
			placeholder="Search by name or town"
			start={icon(Search)}
			type="search"
			value={query}
			onChange={({ currentTarget }) => {
				onQuery(currentTarget.value);
			}}
		/>
		<Select
			aria-label="Kind of customer"
			value={kind}
			onChange={({ currentTarget }) => {
				onKind(currentTarget.value);
			}}
		>
			<option value="all">All customers</option>
			{Object.entries(kinds).map(([value, { label }]) => (
				<option key={value} value={value}>
					{label}
				</option>
			))}
		</Select>
	</FilterBar>
);

export const Records = () => {
	const [query, setQuery] = useState("");
	const [kind, setKind] = useState("all");
	const words = query.trim().toLowerCase();
	const rows = customers.filter(
		(customer) =>
			(kind === "all" || customer.kind === kind) &&
			`${customer.name} ${customer.town}`.toLowerCase().includes(words),
	);
	return (
		<Frame page="customers">
			<Stack>
				<Cluster justify="between">
					<Heading level={1}>Customers</Heading>
					<Link download="customers.csv" href={table(rows)} variant="secondary">
						{icon(Download)} Export
					</Link>
				</Cluster>
				<Panel aria-label="All customers">
					<Stack>
						<Filters kind={kind} query={query} onKind={setKind} onQuery={setQuery} />
						<DataGrid
							aria-label="Customers"
							columns={columns}
							defaultPageSize={6}
							defaultSort={{ column: "last", direction: "descending" }}
							empty={
								<EmptyState>
									<Heading level={2}>Nobody by that name</Heading>
									<Text tone="muted">Try a shorter name or all customers.</Text>
									<Button
										variant="secondary"
										onClick={() => {
											setQuery("");
											setKind("all");
										}}
									>
										Clear the search
									</Button>
								</EmptyState>
							}
							labels={labels}
							rowId={({ name }) => name}
							rows={rows}
						/>
					</Stack>
				</Panel>
			</Stack>
		</Frame>
	);
};
