import { useState } from "react";

import * as Ui from "../../src";
import { pages } from "./data";
import { icon } from "./icons";
import { customerName, findOrders, useCopy } from "./locale";
import { showDialogOn } from "./page";
import { useShop } from "./shop";

// The three newest orders at first, then the five newest that match.
const useOrderResults = (query: string) => {
	const t = useCopy();
	const { orders } = useShop();
	const found = findOrders(t, orders, query).slice(0, query.trim() ? 5 : 3);
	return {
		label: query.trim() ? t.nav.orders : t.search.orders,
		items: found.map(({ customer, id }) => ({
			id: String(id),
			label: t.orders.order(id),
			href: "#orders",
			icon: icon("bag"),
			hint: customerName(t, customer),
			keywords: [customerName(t, customer), String(id)],
		})),
	};
};

/** Ctrl+K or the search button opens one palette for pages, every order and common actions. */
export const Search = () => {
	const t = useCopy();
	const { open, orders } = useShop();
	const [query, setQuery] = useState("");
	const results = useOrderResults(query);
	const groups = [
		{
			label: t.search.pages,
			items: pages.map(({ page, symbol }) => ({
				id: page,
				label: t.nav[page],
				href: `#${page}`,
				icon: icon(symbol),
			})),
		},
		results,
		{
			label: t.search.actions,
			items: [
				{ id: "new-product", label: t.products.add, icon: icon("plus") },
				{ id: "report", label: t.report.title, href: "#builder", icon: icon("download") },
			],
		},
	];
	return (
		<>
			<Ui.IconButton
				aria-keyshortcuts="Control+K"
				aria-label={t.search.label}
				className="desktop"
				command="show-modal"
				commandfor="search"
			>
				{icon("search")}
			</Ui.IconButton>
			<Ui.CommandPalette
				aria-label={t.search.label}
				closeLabel={t.close}
				empty={t.search.empty}
				groups={groups}
				id="search"
				placeholder={t.search.placeholder}
				shortcut="k"
				onQueryChange={setQuery}
				onSelect={(id, event) => {
					const order = orders.find((item) => String(item.id) === id);
					if (order) {
						event.preventDefault();
						open(order.id);
						showDialogOn("orders", "order");
					} else if (id === "new-product") {
						showDialogOn("products", "new-product");
					}
				}}
			/>
		</>
	);
};
