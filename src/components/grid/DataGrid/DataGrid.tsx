import type { MouseEvent, ReactNode } from "react";

import DataTable from "@/components/data/DataTable";
import SortHeader from "@/components/data/SortHeader";
import Skeleton from "@/components/feedback/Skeleton";
import Pagination from "@/components/navigation/Pagination";
import { filled } from "@/shared/content";
import { nextDirection } from "@/shared/sorting";
import type { DataGridColumn } from "@/types/grid";

import { type PagerProps, usePager } from "./pager";
import { type TableProps, useView, type View, type ViewProps } from "./useView";

type DataGridProps<Row> = PagerProps &
	TableProps &
	ViewProps<Row> & {
		/** Stable key of a row. */
		rowId: (row: Row) => string;
		/** Shown instead of the table when there are no rows, such as an EmptyState. Say so when a filter hides them. With server it also shows on an empty page while others may have rows, so do not say there that none exist. */
		empty?: ReactNode;
		/** Shown instead of the table when loading failed, such as an Alert with a button to try again. */
		error?: ReactNode;
		/** Name of the sort buttons in a surrounding form, so sorting works without scripts. The value is a column id and a direction, such as "amount.descending". */
		sortName?: string | undefined;
	};

type Body<Row> = Pick<DataGridProps<Row>, "columns" | "rowId" | "rows">;

// Without scripts, a named button submits the next order with its form. With them, the grid takes the press.
const submit = (name: string, value: string, handled: boolean) => ({
	name,
	type: "submit" as const,
	value,
	onClick: (event: MouseEvent) => {
		if (handled) {
			event.preventDefault();
		}
	},
});

const place = <Row,>({ rowSelect, slot }: DataGridColumn<Row>) => (rowSelect === true ? "select" : slot);

// DataTable reads the place of a date, of actions and of a checkbox in the header too. The other places are for records only.
const headerMarks = <Row,>(column: DataGridColumn<Row>) => {
	const cell = place(column);
	return {
		"data-align": cell === "amount" ? "end" : column.align,
		"data-cell": cell === "actions" || cell === "date" || cell === "select" ? cell : undefined,
	};
};

const sortCell = <Row,>(column: DataGridColumn<Row>, { changeSort, sort }: View<Row>, name: string | undefined) => {
	const { firstDirection = "ascending", header, id } = column;
	const direction = sort?.column === id ? sort.direction : undefined;
	const next = nextDirection(direction, firstDirection);
	return (
		<SortHeader
			key={id}
			{...headerMarks(column)}
			direction={direction}
			firstDirection={firstDirection}
			onSort={(picked) => changeSort?.({ column: id, direction: picked })}
			{...(name !== undefined && { buttonProps: submit(name, `${id}.${next}`, changeSort !== undefined) })}
		>
			{header}
		</SortHeader>
	);
};

const headerRow = <Row,>(columns: Body<Row>["columns"], view: View<Row>, sortName: string | undefined) => (
	<tr>
		{columns.map((column) =>
			column.sortable === true ? (
				sortCell(column, view, sortName)
			) : (
				<th key={column.id} {...headerMarks(column)} scope="col">
					{column.header}
				</th>
			),
		)}
	</tr>
);

const cell = <Row,>(column: DataGridColumn<Row>, content: ReactNode) => {
	const { align, header, id, rowHeader, slot } = column;
	const marks = {
		"data-align": align,
		"data-cell": place(column),
		"data-label": slot === "field" ? header : undefined,
	};
	return rowHeader === true ? (
		<th key={id} {...marks} scope="row">
			{content}
		</th>
	) : (
		<td key={id} {...marks}>
			{content}
		</td>
	);
};

const bodyRows = <Row,>({ columns, rowId }: Body<Row>, shown: readonly Row[]) =>
	shown.map((row) => (
		<tr key={rowId(row)}>
			{columns.map((column) => cell(column, column.cell ? column.cell(row) : column.value?.(row)))}
		</tr>
	));

// It takes the room of one line of text. A record gives a cell only the width of its content, so it brings its own.
const wait = () => <Skeleton className="baui-data-grid-wait" />;

// Placeholders keep the height of a full page until the first rows arrive.
const placeholders = <Row,>(columns: Body<Row>["columns"], count: number) =>
	Array.from({ length: count }, (_, index) => (
		<tr key={`placeholder-${String(index)}`} aria-hidden="true">
			{columns.map((column) => cell({ ...column, rowHeader: false }, wait()))}
		</tr>
	));

// A sum of rows that have not arrived would read as a real zero.
const total = <Row,>({ footer }: DataGridColumn<Row>, rows: readonly Row[], loading: boolean) => {
	if (typeof footer !== "function") {
		return footer;
	}
	return loading ? wait() : footer(rows);
};

const totals = <Row,>({ columns, rows }: Body<Row>, loading: boolean) =>
	columns.some(({ footer }) => filled(footer)) && (
		<tfoot>
			<tr>{columns.map((column) => cell(column, total(column, rows, loading)))}</tr>
		</tfoot>
	);

// Zeros in the totals and below the table would look like a failed load.
const message = (columns: number, text: ReactNode) => (
	<tr>
		<td className="baui-data-grid-none" colSpan={columns}>
			{text}
		</td>
	</tr>
);

const table = <Row,>(body: Body<Row>, view: View<Row>, sortName: string | undefined, status: ReactNode) => {
	const loading = view.busy && body.rows.length === 0;
	return (
		<DataTable {...view.table} compact={body.columns.some(({ slot }) => slot !== undefined) && "controls"}>
			<thead>{headerRow(body.columns, view, sortName)}</thead>
			<tbody>
				{loading && placeholders(body.columns, view.pageSize ?? 5)}
				{view.empty ? message(body.columns.length, status) : bodyRows(body, view.shown)}
			</tbody>
			{!view.empty && totals(body, loading)}
		</DataTable>
	);
};

// The numbers of rows that are still loading, or that failed to load, would be wrong.
const statusText = <Row,>(labels: PagerProps["labels"], view: View<Row>, failed: boolean) => {
	if (view.busy) {
		return labels.loading;
	}
	return !failed && ((view.empty && !view.elsewhere ? labels.none : undefined) ?? labels.range(...view.range));
};

const pages = (pager: ReturnType<typeof usePager>, status: string | false | undefined) =>
	pager && <Pagination {...pager} range={filled(status) ? <span aria-hidden="true">{status}</span> : undefined} />;

/**
 * Sort and page many similar records. Describe each column once. Pass filtered rows, for example from a FilterBar.
 *
 * @use Many records to sort, page and compare, such as all orders.
 * @instead DataTable for a few rows, or one you sort yourself.
 * @instead List when each row is one thing to open, not columns to compare.
 * @tip Put a search field and at most three filters above it. Order the columns by what people look for first, and
 * keep them under about seven.
 */
const DataGrid = <Row,>({
	empty,
	error,
	labels,
	pageHref,
	pageSizes,
	rowId,
	sortName,
	...props
}: DataGridProps<Row>) => {
	const { columns, dir, hidden, lang, rows } = props;
	const view = useView(props);
	const pager = usePager({ labels, pageHref, pageSizes }, view);
	const failed = filled(error);
	const instead = failed ? error : view.empty && empty;
	const replaced = filled(instead);
	const status = statusText(labels, view, failed);
	return (
		<div className="baui-data-grid" dir={dir} hidden={hidden} lang={lang}>
			<p aria-live="polite" className="baui-sr">
				{status}
			</p>
			{replaced ? instead : table({ columns, rowId, rows }, view, sortName, status)}
			{!failed && (!view.empty || view.elsewhere) && pages(pager, !view.empty && status)}
		</div>
	);
};

export default DataGrid;
