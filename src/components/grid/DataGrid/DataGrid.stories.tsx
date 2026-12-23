import { choice, example, translated } from "@stories/example";
import { columnNames, FilteredProducts, items, Products } from "@stories/grid";
import { fn } from "storybook/test";

import Panel from "@/components/layout/Panel";

import DataGrid from "./DataGrid";

export default { title: "Grid/DataGrid", component: DataGrid };

const link = (page: number) => `#products-page-${String(page)}`;
const report = { page: fn(), pageSize: fn(), sort: fn() };
const only = (values: Record<string, unknown>) => ({
	control: "select",
	options: Object.keys(values),
	mapping: values,
});

export const Playground = example(
	"DataGrid",
	{
		"aria-label": "Products",
		columns: columnNames(),
		defaultPageSize: 5,
		defaultSort: { column: "stock", direction: "ascending" },
		labels: {
			pages: "Pages of products",
			previous: "Previous page",
			next: "Next page",
			page: (page) => `Page ${String(page)}`,
			pageSize: "Per page",
			range: (first, last, total) => `${String(first)}–${String(last)} of ${String(total)} products`,
			loading: "Loading products",
			none: "No products yet",
		},
		onPageChange: report.page,
		onPageSizeChange: report.pageSize,
		onSortChange: report.sort,
		pageSizes: [5, 10],
		rowId: String,
		rows: items,
	},
	(props) => (
		<Panel>
			<Products {...props} />
		</Panel>
	),
	{
		onPageChange: choice("Log the page", report.page),
		onPageSizeChange: choice("Log the page size", report.pageSize),
		onSortChange: choice("Log the order", report.sort),
		pageHref: choice("Page links", link),
		rowId: only({ "Whole row": String }),
		rows: only({ "Nine products": items, "No products": [] }),
	},
);

const digits = new Intl.NumberFormat("ar-EG");

export const Translated = translated(Playground, {
	"aria-label": "المنتجات",
	columns: columnNames("ar"),
	labels: {
		pages: "صفحات المنتجات",
		previous: "الصفحة السابقة",
		next: "الصفحة التالية",
		number: (value) => digits.format(value),
		page: (page) => `الصفحة ${digits.format(page)}`,
		pageSize: "لكل صفحة",
		range: (first, last, total = 0) =>
			`${digits.format(first)}–${digits.format(last)} من ${digits.format(total)} منتجات`,
		loading: "جارٍ تحميل المنتجات",
		none: "لا توجد منتجات بعد",
	},
});

/** Filter the rows before the grid. When the page no longer exists, the last one shows. */
export const Filtered = {
	...example("DataGrid", Playground.args, (props) => (
		<Panel>
			<FilteredProducts {...props} />
		</Panel>
	)),
	name: "Filtered",
};
