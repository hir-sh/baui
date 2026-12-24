import { useState } from "react";

import * as Ui from "../../../src";
import { customerOf } from "../data/customers";
import { orders } from "../data/orders";
import { customers } from "../data/stats";
import { icon } from "../parts";
import { useShop } from "../shop";
import { useText } from "../text";
import { places } from "./places";

// Names lead to the latest orders of a person, a number to any order.
const useOrders = (query: string) => {
	const { code } = useText();
	if (query === "") {
		return orders.slice(0, 3);
	}
	return /^\p{Nd}+$/u.test(query)
		? orders.filter(({ id }) => String(id).includes(query) || code(id).includes(query)).slice(0, 50)
		: orders.slice(0, 400);
};

const useGroups = (query: string) => {
	const { code, join, money, of, say, tag } = useText();
	const searches = query !== "";
	const found = useOrders(query);
	const { catalog } = useShop();
	return [
		{
			label: say("Pages", "الصفحات"),
			items: places.map(([page, name, symbol]) => ({
				id: page,
				label: of(name),
				href: `#${page}`,
				icon: icon(symbol),
			})),
		},
		{
			label: say("Customers", "العملاء"),
			items: (searches ? customers : customers.slice(0, 2)).map(({ city, id, name }) => ({
				id: `customer-${String(id)}`,
				label: of(name),
				href: `#customers/${String(id)}`,
				icon: icon("users"),
				hint: of(city),
				keywords: name,
			})),
		},
		{
			label: say("Orders", "الطلبات"),
			items: found.map(({ customer, id, total }) => ({
				id: `order-${String(id)}`,
				label: say(`Order ${code(id)}`, `الطلب ${code(id)}`),
				href: `#orders/${String(id)}`,
				icon: icon("bag"),
				hint: join(of(customerOf(customer).name), money(total)),
				keywords: [...customerOf(customer).name, String(id)],
			})),
		},
		{
			label: say("Products", "المنتجات"),
			items: (searches ? catalog : catalog.slice(0, 2)).map(({ id, name, price }) => ({
				id: `product-${id}`,
				label: of(name),
				href: `#products/${id}`,
				icon: icon("package"),
				hint: tag(price),
				keywords: name,
			})),
		},
	];
};

/** Everything a shop owner looks for: pages, orders, people and products. */
export const Search = () => {
	const { say } = useText();
	const [query, setQuery] = useState("");
	const groups = useGroups(query.trim());
	return (
		<Ui.CommandPalette
			aria-label={say("Search the shop", "ابحث في المتجر")}
			closeLabel={say("Close", "إغلاق")}
			empty={say("Nothing found. Try a name or an order number.", "لا نتائج. جرّب اسمًا أو رقم طلب.")}
			groups={groups}
			id="search"
			placeholder={say("Orders, people, products", "طلبات وعملاء ومنتجات")}
			shortcut="k"
			onQueryChange={setQuery}
		/>
	);
};
