import { useRef, useState } from "react";

import * as Ui from "../src";
import { customerOf } from "./shop/data/customers";
import { orders } from "./shop/data/orders";
import { StateBadge, useStateName } from "./shop/parts";
import { english } from "./shop/text";

// Every third order reaches back far enough to have some of each status.
const rows = orders
	.filter((_, index) => index % 3 === 0)
	.slice(0, 14)
	.map(({ customer, id, state, total }) => ({ id, customer: customerOf(customer).name[0], state, price: total }));
const pageSize = 4;
interface Sort {
	by: "id" | "price";
	direction: "ascending" | "descending";
}

// Native form buttons also work against a server. This local example has no server to query.
const column = (by: Sort["by"], label: string, sort: Sort, update: (next: Sort) => void) => {
	const current = sort.by === by;
	const toggle = () => {
		update({ by, direction: current && sort.direction === "ascending" ? "descending" : "ascending" });
	};
	return (
		<Ui.SortHeader buttonProps={{ onClick: toggle }} {...(current ? { direction: sort.direction } : {})}>
			{label}
		</Ui.SortHeader>
	);
};

const head = (sort: Sort, update: (next: Sort) => void) => (
	<thead>
		<tr>
			{column("id", "Order", sort, update)}
			<th>Customer</th>
			<th>Status</th>
			{column("price", "Amount", sort, update)}
		</tr>
	</thead>
);

const list = (query: string, sort: Sort, nameOf: ReturnType<typeof useStateName>) => {
	const term = query.trim().toLowerCase();
	return rows
		.filter(({ customer, id, state }) => `#${String(id)} ${customer} ${nameOf(state)}`.toLowerCase().includes(term))
		.sort((a, b) => (sort.direction === "ascending" ? a[sort.by] - b[sort.by] : b[sort.by] - a[sort.by]));
};

const row = ({ customer, id, price, state }: (typeof rows)[number]) => (
	<tr key={id}>
		<th data-cell="id" scope="row">
			#{id}
		</th>
		<td data-cell="primary">{customer}</td>
		<td data-cell="status">
			<StateBadge state={state} />
		</td>
		<td data-cell="amount">{english.money(price)}</td>
	</tr>
);

const Pager = ({ count, goTo, page }: { page: number; count: number; goTo: (page: number) => void }) => (
	<Ui.Pagination
		aria-label="Order pages"
		count={Math.ceil(count / pageSize)}
		nextLabel="Next page"
		page={page}
		pageLabel={(item) => `Page ${String(item)}`}
		previousLabel="Previous page"
		onPageChange={goTo}
	/>
);

const Empty = ({ reset }: { reset: () => void }) => (
	<Ui.EmptyState>
		<p>Try a different name or number.</p>
		<Ui.Button onClick={reset}>Show all orders</Ui.Button>
	</Ui.EmptyState>
);

const range = (start: number, visible: number, count: number) =>
	count === 0
		? "No matching orders"
		: `Showing ${String(start + 1)} to ${String(start + visible)} of ${String(count)} orders`;

export const OrderSearch = () => {
	const inputRef = useRef<HTMLInputElement>(null);
	const resultsRef = useRef<HTMLDivElement>(null);
	const [query, setQuery] = useState("");
	const [sort, setSort] = useState<Sort>({ by: "id", direction: "descending" });
	const [page, setPage] = useState(1);
	const results = list(query, sort, useStateName());
	const update = (next: Sort) => {
		setSort(next);
		setPage(1);
	};
	const start = (page - 1) * pageSize;
	const visible = results.slice(start, start + pageSize);
	const reset = () => {
		setQuery("");
		inputRef.current?.focus();
	};
	const goTo = (next: number) => {
		setPage(next);
		resultsRef.current?.focus();
	};
	return (
		<Ui.Panel aria-label="Order search">
			<Ui.Stack>
				<Ui.Field help="Search by customer, order number or status, such as delivered." label="Find orders">
					{(control) => (
						<Ui.Input
							ref={inputRef}
							{...control}
							type="search"
							value={query}
							onChange={(event) => {
								setQuery(event.currentTarget.value);
								setPage(1);
							}}
						/>
					)}
				</Ui.Field>
				<output aria-live="polite">{range(start, visible.length, results.length)}</output>
				<Ui.DataTable
					aria-label="Order results"
					compact="controls"
					hidden={results.length === 0}
					scrollProps={{ ref: resultsRef, role: "region", "aria-label": "Matching orders" }}
				>
					{head(sort, update)}
					<tbody>{visible.map(row)}</tbody>
				</Ui.DataTable>
				{results.length === 0 && <Empty reset={reset} />}
				{results.length > pageSize && <Pager count={results.length} goTo={goTo} page={page} />}
			</Ui.Stack>
		</Ui.Panel>
	);
};
