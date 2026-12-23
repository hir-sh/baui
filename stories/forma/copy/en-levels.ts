import { formats, plural } from "../format";

const f = formats("en-US");

/** Copy of the stock table. */
export const levels = {
	title: "All products",
	product: "Product",
	category: "Category",
	status: "Status",
	low: "Low",
	enough: "Enough",
	sold: "Sold in 14 days",
	stock: "In stock",
	value: "Stock value",
	total: "Total",
	grid: {
		pages: "Pages of products",
		previous: "Previous page",
		next: "Next page",
		range: (first: number, last: number) => plural(f, last - first + 1, { one: "# product", other: "# products" }),
	},
};
