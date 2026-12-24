import type { ReactNode } from "react";

/** One column of a DataGrid. It describes the table and the compact record on a phone at once. */
export interface DataGridColumn<Row> {
	/** Stable key, also the value of sort.column. */
	id: string;
	/** Visible column name. */
	header: string;
	/** What the column sorts by, and its text without cell. Use a timestamp or an ISO date for dates. */
	value?: (row: Row) => number | string | null | undefined;
	/** Content of the cell, such as a formatted price, a Badge or a Link. Defaults to the value. */
	cell?: (row: Row) => ReactNode;
	/** Place in the compact record on narrow screens. "date" hides there unless the column is sortable, and "field" shows the column name beside its content. Once one column has a slot, a column without one shows its content there without its name. Without any slot the table keeps its columns and scrolls. */
	slot?: "actions" | "amount" | "date" | "field" | "id" | "primary" | "secondary" | "status";
	/** Set it for numbers, so the header, the cells and the total line up at the end. An "amount" and the last column do so without it. */
	align?: "end";
	/** Names each row for screen readers. Set it on the column that identifies the record. */
	rowHeader?: boolean;
	/** Set it on the column whose Checkbox picks its row, without a slot. Put that column first. In the compact record its checkbox stands before the text. */
	rowSelect?: boolean;
	/** Offer sorting in the header. Needs value or compare, unless a server sorts. */
	sortable?: boolean;
	/** Direction of the first press, such as descending for newest first. Defaults to ascending. */
	firstDirection?: "ascending" | "descending";
	/** Own ascending order. By default numbers sort by size, text by the rules of lang, and rows without a value come last. */
	compare?: (a: Row, b: Row) => number;
	/** Content of the totals row, such as a sum. A function gets all rows of the grid, not only the visible page. With server the grid has just one page, so pass the server's own total as content instead. */
	footer?: ReactNode | ((rows: readonly Row[]) => ReactNode);
}

/** Order of the rows in a DataGrid: one column and its direction. */
export interface DataGridSort {
	/** id of the sorted column. */
	column: string;
	direction: "ascending" | "descending";
}

/** Visible text and accessible names of a DataGrid's pages, in the page's language. */
export interface DataGridLabels {
	/** Name of the page navigation, such as "Pages of orders". */
	pages: string;
	/** Accessible name of the previous page control. */
	previous: string;
	/** Accessible name of the next page control. */
	next: string;
	/** Visible rows, such as "21–40 of 312 orders". Also announced after paging. The total is missing while a server does not know it. */
	range: (first: number, last: number, total: number | undefined) => string;
	/** Text of a page number or page size, such as in Arabic digits. Defaults to plain digits. */
	number?: ((value: number) => string) | undefined;
	/** Accessible name of a page, such as "Page 3". Defaults to the bare number. */
	page?: ((page: number) => string) | undefined;
	/** Visible label of the page size picker, such as "Per page". Required to show it. */
	pageSize?: string | undefined;
	/** Takes the place of range while aria-busy is set, such as "Loading orders". */
	loading?: string | undefined;
	/** The one line in the table when there are no rows and empty is not set, such as "No orders yet". Also announced. Without it the line is range with zeros, so set one of the two. An empty server page beside pages with rows keeps range. */
	none?: string | undefined;
}
