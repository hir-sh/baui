import { type ComponentProps, useEffect, useMemo, useRef } from "react";

import type DataTable from "@/components/data/DataTable";
import { useControlled } from "@/hooks/useControlled";
import type { GridLayout } from "@/shared/grid/columns";
import type { DataGridColumn, DataGridSort } from "@/types/grid";

import { pageCount, pageRows, shownRange, visiblePage } from "./pages";
import { sortRows } from "./sort";
import { type LayoutProps, useLayout } from "./useLayout";

export type ViewProps<Row> = {
	/** Columns in reading order. Define them outside the component, or the rows sort again on every render. */
	columns: readonly DataGridColumn<Row>[];
	/** Records to show, already filtered. */
	rows: readonly Row[];
	/** Set it when a server sorts and pages. Then rows holds one finished page, and pageSize is required: the number of rows on a full page. Pass the total, or hasNext when the server does not count. Handle onSortChange and onPageChange, or let sortName and pageHref load the next page. */
	server?: { total?: number | undefined; hasNext?: boolean | undefined } | undefined;
	/** Sorted column and direction. Omit it to let the grid keep them. */
	sort?: DataGridSort | undefined;
	/** First order when sort is not controlled. */
	defaultSort?: DataGridSort | undefined;
	/** Called with the next order when people press a column name. The grid then starts again at page 1 without calling onPageChange, so load page 1 here, and set page to 1 if you control it. */
	onSortChange?: ((sort: DataGridSort) => void) | undefined;
	/** Current page, counted from 1. When filtered or removed rows no longer reach it, the grid shows the last page instead. With server it asks for the last page through onPageChange, or links to it below empty. */
	page?: number | undefined;
	/** First page when page is not controlled. */
	defaultPage?: number | undefined;
	/** Called with the picked page. With server, also with the last page once the total no longer reaches the current one. A new order or page size does not call it. */
	onPageChange?: ((page: number) => void) | undefined;
	/** Rows per page. Omit it and defaultPageSize to show every row. */
	pageSize?: number | undefined;
	/** First number of rows per page when pageSize is not controlled. */
	defaultPageSize?: number | undefined;
	/** Called with the picked page size. The grid then starts again at page 1 without calling onPageChange, so load page 1 here, and set page to 1 if you control it. */
	onPageSizeChange?: ((pageSize: number) => void) | undefined;
	// Without its size, a server's page says neither how many pages there are nor which rows it holds.
} & ({ server?: undefined } | { pageSize: number });

/** Props of the table itself. */
export type TableProps = Omit<ComponentProps<typeof DataTable>, "children" | "compact">;

export interface View<Row> {
	/** Whether the page is empty although another one may have rows. */
	elsewhere: boolean;
	busy: boolean;
	changePageSize: ((pageSize: number) => void) | undefined;
	changeSort: ((sort: DataGridSort) => void) | undefined;
	count: number | undefined;
	/** Whether there is nothing to show, now that loading is over. */
	empty: boolean;
	hasNext: boolean;
	page: number;
	pageSize: number | undefined;
	layout: GridLayout<DataGridColumn<Row>>;
	/** Position of the first and last visible row, and the number of all rows. */
	range: readonly [first: number, last: number, total: number | undefined];
	showPage: ((page: number) => void) | undefined;
	shown: readonly Row[];
	sort: DataGridSort | undefined;
	table: TableProps;
}

// A server alone knows its rows. When its total no longer reaches the current page, ask once for the last one.
const useLastPage = (page: number | undefined, show: ((page: number) => void) | undefined) => {
	const askedRef = useRef<number>(undefined);
	useEffect(() => {
		if (page !== undefined && page !== askedRef.current) {
			show?.(page);
		}
		askedRef.current = page;
	}, [page, show]);
};

const useSorted = <Row>(
	{ columns, rows, server }: Pick<ViewProps<Row>, "columns" | "rows" | "server">,
	sort: DataGridSort | undefined,
	lang: string | undefined,
) => {
	const column = server ? undefined : columns.find(({ id }) => id === sort?.column);
	const direction = sort?.direction ?? "ascending";
	return useMemo(() => sortRows(rows, column, direction, lang), [column, direction, lang, rows]);
};

// A total of 0 rules out every other page.
const emptiness = (
	{ busy, hasNext, page, total }: Pick<View<unknown>, "busy" | "hasNext" | "page"> & { total: number | undefined },
	rows: number,
) => {
	const empty = !busy && rows === 0;
	return { elsewhere: empty && (page > 1 || hasNext) && total !== 0, empty };
};

/** Order, page, visible rows and columns of a grid. The caller controls each part or leaves it to the grid. The other props go to the table. */
export const useView = <Row>({
	columns,
	defaultPage = 1,
	defaultPageSize,
	defaultSort,
	onPageChange,
	onPageSizeChange,
	onSortChange,
	page: givenPage,
	pageSize: givenPageSize,
	rows,
	server,
	sort: givenSort,
	...others
}: LayoutProps & TableProps & ViewProps<Row>): View<Row> => {
	const { layout, table } = useLayout(columns, others);
	const busy = String(table["aria-busy"]) === "true";
	const [sort, setSort] = useControlled(givenSort, () => defaultSort);
	const [asked, setPage] = useControlled(givenPage, () => defaultPage);
	const [pageSize, setPageSize] = useControlled(givenPageSize, () => defaultPageSize);
	const sorted = useSorted({ columns, rows, server }, sort, table.lang);
	const total = server ? server.total : rows.length;
	const page = visiblePage({ page: asked, pageSize, total });
	const hasNext = server?.hasNext === true;
	// Without a handler, a server gets the change from a link or a form instead.
	const handled = <T>(change: (next: T) => void, handler: ((next: T) => void) | undefined) =>
		server && !handler
			? undefined
			: (next: T) => {
					change(next);
					handler?.(next);
				};
	const showPage = handled(setPage, onPageChange);
	useLastPage(server && !busy && page !== asked ? page : undefined, showPage);
	// The rows of a server are one finished page.
	const shown = pageRows(sorted, server ? 1 : page, pageSize);
	return {
		...emptiness({ busy, hasNext, page: asked, total }, rows.length),
		busy,
		// A new order or page size starts again at the first page.
		changePageSize: handled((next: number) => {
			setPageSize(next);
			setPage(1);
		}, onPageSizeChange),
		changeSort: handled((next: DataGridSort) => {
			setSort(next);
			setPage(1);
		}, onSortChange),
		count: pageCount({ pageSize, total }),
		hasNext,
		layout,
		page,
		pageSize,
		range: [...shownRange(page, pageSize, shown.length), total],
		showPage,
		shown,
		sort,
		table,
	};
};
