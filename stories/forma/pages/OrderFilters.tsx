import * as Ui from "../../../src";
import { icon } from "../icons";
import { useCopy } from "../locale";
import type { Filter } from "../shop";
import type { Orders } from "./useOrders";

const filters: readonly Filter[] = ["all", "pending", "shipped", "delivered", "refunded"];

// Chips where they fit in a row. A narrow panel gets one select with the same choices.
const States = ({ filter, orders, show }: Orders) => {
	const t = useCopy();
	const count = (state: Filter) =>
		t.f.count(orders.filter((order) => state === "all" || order.state === state).length);
	return (
		<>
			<Ui.ChipGroup aria-label={t.orders.filter} className="store-roomy">
				{filters.map((state) => (
					<Ui.Chip
						key={state}
						checked={filter === state}
						count={count(state)}
						name="order-status"
						type="radio"
						value={state}
						onChange={() => {
							show({ filter: state });
						}}
					>
						{t.orders.filters[state]}
					</Ui.Chip>
				))}
			</Ui.ChipGroup>
			<div className="store-narrow">
				<Ui.Select
					aria-label={t.orders.filter}
					icon={icon("filter")}
					value={filter}
					variant="filter"
					onChange={(event) => {
						show({ filter: filters.find((state) => state === event.currentTarget.value) ?? "all" });
					}}
				>
					{filters.map((state) => (
						<option key={state} value={state}>
							{t.orders.filters[state]} ({count(state)})
						</option>
					))}
				</Ui.Select>
			</div>
		</>
	);
};

export const Filters = (view: Orders) => {
	const t = useCopy();
	const { filter, query, show } = view;
	const applied =
		filter === "all"
			? []
			: [
					{
						id: "status",
						label: t.orders.applied(t.orders.filters[filter]),
						removeLabel: t.orders.remove(t.orders.filters[filter]),
						href: "#orders",
					},
				];
	return (
		<Ui.FilterBar
			aria-label={t.orders.filtersLabel}
			clearHref="#orders"
			clearLabel={t.orders.clear}
			filters={applied}
			filtersLabel={t.orders.active}
			onClear={() => {
				show({ filter: "all", query: "" });
			}}
			onRemove={() => {
				show({ filter: "all" });
			}}
		>
			<Ui.Suggestions
				aria-label={t.orders.search}
				options={Object.values(t.customers).map((name) => ({ value: name }))}
				placeholder={t.orders.searchPlaceholder}
				type="search"
				value={query}
				onChange={(event) => {
					show({ query: event.currentTarget.value });
				}}
			/>
			<States {...view} />
		</Ui.FilterBar>
	);
};
