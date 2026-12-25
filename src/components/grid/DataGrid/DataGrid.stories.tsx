import { choice, example, translated } from "@stories/example";
import { columnNames, extrasOf, FilteredProducts, items, Products } from "@stories/grid";
import { fn } from "storybook/test";

import Panel from "@/components/layout/Panel";

import DataGrid from "./DataGrid";

export default { title: "Grid/DataGrid", component: DataGrid };

const link = (page: number) => `#products-page-${String(page)}`;
const report = { page: fn(), pageSize: fn(), sort: fn() };
const { labels: extraLabels, ...extras } = extrasOf();
const labels = {
	pages: "Pages of products",
	previous: "Previous page",
	next: "Next page",
	page: (page: number) => `Page ${String(page)}`,
	pageSize: "Per page",
	range: (first: number, last: number, total?: number) =>
		`${String(first)}–${String(last)} of ${String(total)} products`,
	loading: "Loading products",
	none: "No products yet",
};
const allLabels = { ...labels, ...extraLabels };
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
		labels,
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
		actions: choice("Order more", extras.actions),
		detail: choice("Value of the stock", extras.detail),
		labels: only({ "Without extras": labels, "With every extra": allLabels }),
		onColumnOrderChange: choice("Log the columns", fn()),
		onColumnWidthsChange: choice("Log the widths", fn()),
		onExpandedChange: choice("Log the open rows", fn()),
		onHiddenColumnsChange: choice("Log the hidden columns", fn()),
		onPageChange: choice("Log the page", report.page),
		onPageSizeChange: choice("Log the page size", report.pageSize),
		onSelectedChange: choice("Log the picked rows", fn()),
		onSortChange: choice("Log the order", report.sort),
		pageHref: choice("Page links", link),
		rowId: only({ "Whole row": String }),
		rowName: choice("Number and name", extras.rowName),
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

/** Labels turn on the column menu, the widths, the details and the checkboxes. Use only the ones people need every day. */
export const Extras = {
	...Playground,
	name: "Extras",
	args: { ...Playground.args, ...extras, defaultHiddenColumns: ["date"], labels: allLabels },
};

const { labels: arabicLabels, ...arabicExtras } = extrasOf("ar");

export const ExtrasTranslated = {
	...Extras,
	name: "Extras in Arabic",
	args: {
		...Extras.args,
		...Translated.args,
		...arabicExtras,
		defaultHiddenColumns: ["date"],
		labels: { ...Translated.args.labels, ...arabicLabels },
	},
};
