// Records: filters above one full-width table, a written status per row, an empty state and paging.
import {
	Badge,
	Button,
	Cluster,
	DataTable,
	EmptyState,
	FilterBar,
	Heading,
	Input,
	Pagination,
	PaginationLink,
	Panel,
	PanelHeader,
	Select,
	Shell,
	Stack,
	Text,
	Theme,
} from "baui";
import { useState } from "react";

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const day = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const tones = { Delivered: "success", Pending: "warning", Shipped: "info" } as const;
type State = keyof typeof tones;

const orders: { id: number; customer: string; date: string; status: State; amount: number }[] = [
	{ id: 1048, customer: "Sophia Ellis", date: "2026-12-14", status: "Delivered", amount: 449 },
	{ id: 1047, customer: "James Wilson", date: "2026-12-14", status: "Pending", amount: 119 },
	{ id: 1046, customer: "Maya Bennett", date: "2026-12-13", status: "Shipped", amount: 79 },
	{ id: 1045, customer: "Noah Taylor", date: "2026-12-13", status: "Delivered", amount: 279 },
	{ id: 1044, customer: "Amelia Scott", date: "2026-12-12", status: "Shipped", amount: 199 },
];

const Rows = ({ rows }: { rows: typeof orders }) =>
	rows.map(({ amount, customer, date, id, status }) => (
		<tr key={id}>
			<th data-cell="id" scope="row">
				#{id}
			</th>
			<td data-cell="primary">{customer}</td>
			<td data-cell="date">
				<time dateTime={date}>{day.format(new Date(`${date}T12:00`))}</time>
			</td>
			<td data-cell="status">
				<Badge tone={tones[status]}>{status}</Badge>
			</td>
			<td data-cell="amount">{money.format(amount)}</td>
		</tr>
	));

interface FilterProps {
	descending: boolean;
	query: string;
	status: string;
	onDescending: (descending: boolean) => void;
	onQuery: (query: string) => void;
	onStatus: (status: string) => void;
}

const Filters = ({ descending, onDescending, onQuery, onStatus, query, status }: FilterProps) => (
	<FilterBar aria-label="Order filters">
		<Input
			aria-label="Search orders"
			placeholder="Search by name or number"
			type="search"
			value={query}
			onChange={(event) => {
				onQuery(event.currentTarget.value);
			}}
		/>
		<Select
			aria-label="Filter by status"
			value={status}
			onChange={(event) => {
				onStatus(event.currentTarget.value);
			}}
		>
			<option value="all">All statuses</option>
			{Object.keys(tones).map((tone) => (
				<option key={tone}>{tone}</option>
			))}
		</Select>
		<Select
			aria-label="Sort orders"
			value={descending ? "high" : "low"}
			onChange={(event) => {
				onDescending(event.currentTarget.value === "high");
			}}
		>
			<option value="high">Highest amount first</option>
			<option value="low">Lowest amount first</option>
		</Select>
	</FilterBar>
);

const Results = ({ onReset, rows }: { rows: typeof orders; onReset: () => void }) =>
	rows.length === 0 ? (
		<EmptyState>
			<Heading level={3}>No matching orders</Heading>
			<Text tone="muted">Try another name or status.</Text>
			<Button variant="secondary" onClick={onReset}>
				Clear filters
			</Button>
		</EmptyState>
	) : (
		<DataTable aria-label="Orders" compact>
			<thead>
				<tr>
					<th scope="col">Order</th>
					<th scope="col">Customer</th>
					<th data-cell="date" scope="col">
						Placed
					</th>
					<th scope="col">Status</th>
					<th scope="col">Total</th>
				</tr>
			</thead>
			<tbody>
				<Rows rows={rows} />
			</tbody>
		</DataTable>
	);

export const Records = () => {
	const [query, setQuery] = useState("");
	const [status, setStatus] = useState("all");
	const [descending, setDescending] = useState(true);
	const rows = orders
		.filter((order) => status === "all" || order.status === status)
		.filter((order) => `#${String(order.id)} ${order.customer}`.toLowerCase().includes(query.trim().toLowerCase()))
		.sort((a, b) => (descending ? b.amount - a.amount : a.amount - b.amount));
	const reset = () => {
		setQuery("");
		setStatus("all");
	};
	return (
		<Theme className="app" lang="en">
			<Shell>
				<main>
					<Stack>
						<Heading level={1}>Orders</Heading>
						<Panel aria-labelledby="orders-title" fullWidth>
							<PanelHeader>
								<Heading id="orders-title">All orders</Heading>
								<Text tone="muted">{rows.length} shown</Text>
							</PanelHeader>
							<Stack>
								<Filters
									descending={descending}
									query={query}
									status={status}
									onDescending={setDescending}
									onQuery={setQuery}
									onStatus={setStatus}
								/>
								<Results rows={rows} onReset={reset} />
								<Cluster justify="end">
									<Pagination aria-label="Order pages">
										<PaginationLink href="?page=1" active>
											1
										</PaginationLink>
										<PaginationLink href="?page=2" rel="next">
											2
										</PaginationLink>
									</Pagination>
								</Cluster>
							</Stack>
						</Panel>
					</Stack>
				</main>
			</Shell>
		</Theme>
	);
};
