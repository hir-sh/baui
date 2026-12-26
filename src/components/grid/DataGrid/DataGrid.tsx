import { type ReactElement, type ReactNode, type RefObject, useId } from "react";

import IconButton from "@/components/actions/IconButton";
import DataTable from "@/components/data/DataTable";
import Checkbox from "@/components/forms/Checkbox";
import Icon from "@/components/foundations/Icon";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import ColumnMenu from "@/components/grid/ColumnMenu";
import GridBar from "@/components/grid/GridBar";
import GridHead from "@/components/grid/GridHead";
import GridRows from "@/components/grid/GridRows";
import Pagination from "@/components/navigation/Pagination";
import { filled } from "@/shared/content";
import { ownActions } from "@/shared/grid/columns";
import type { DataGridColumn, DataGridLabels } from "@/types/grid";

import { type GridProps, useGrid } from "./useGrid";
import { useHome } from "./useHome";

type DataGridProps<Row> = GridProps<Row> & {
	/** What a row is called in the names of its checkbox and of the button that opens it. Defaults to the value of the rowHeader column. */
	rowName?: ((row: Row) => string) | undefined;
	/** More about a row, such as the items of an order. It opens below the row, as wide as the table. Return nothing for a row without more to show. It needs labels.detail. Without scripts all details show. */
	detail?: ((row: Row) => ReactNode) | undefined;
	/** What people do with the picked rows, usually one or two Buttons. They stand in a bar that shows while rows are picked. Call clear once it is done. It needs labels.selection. */
	actions?: ((selected: readonly string[] | "all", clear: () => void) => ReactNode) | undefined;
	/** Shown instead of the table when there are no rows, such as an EmptyState. Say so when a filter hides them. With server it also shows on an empty page while others may have rows, so do not say there that none exist. */
	empty?: ReactNode;
	/** Shown instead of the table when loading failed, such as an Alert with a button to try again. */
	error?: ReactNode;
	/** Name of the sort buttons in a surrounding form, so sorting works without scripts. The value is a column id and a direction, such as "amount.descending". */
	sortName?: string | undefined;
};

type Grid<Row> = ReturnType<typeof useGrid<Row>>;

// The numbers of rows that are still loading, or that failed to load, would be wrong.
const statusText = (
	labels: DataGridLabels,
	view: Pick<Grid<unknown>["view"], "busy" | "elsewhere" | "empty" | "range">,
	failed: boolean,
) => {
	if (view.busy) {
		return labels.loading;
	}
	return !failed && ((view.empty && !view.elsewhere ? labels.none : undefined) ?? labels.range(...view.range));
};

const pages = (pager: Grid<unknown>["pager"], status: string | false | undefined) =>
	pager && <Pagination {...pager} range={filled(status) ? <span aria-hidden="true">{status}</span> : undefined} />;

type Own<Row> = Pick<DataGridProps<Row>, "columns" | "detail" | "labels" | "rowId" | "rowName" | "rows" | "sortName">;

// People hear the name of a row before they pick or open it.
const nameOf = <Row,>({ columns, rowId, rowName }: Own<Row>, row: Row) =>
	rowName?.(row) ?? String(columns.find(({ rowHeader }) => rowHeader === true)?.value?.(row) ?? rowId(row));

const pickColumn = <Row,>(props: Own<Row>, { has, toggle }: Grid<Row>["selection"]): DataGridColumn<Row>[] => {
	const { selection } = props.labels;
	const cell = (row: Row) => (
		<Checkbox
			checked={has(props.rowId(row))}
			className="baui-grid-pick"
			label={<VisuallyHidden>{selection?.row(nameOf(props, row))}</VisuallyHidden>}
			onChange={() => {
				toggle(props.rowId(row));
			}}
		/>
	);
	return selection ? [{ id: "baui-pick", header: "", rowSelect: true, cell }] : [];
};

const detailOf = <Row,>(props: Own<Row>) => {
	const { detail, labels } = props;
	const name = labels.detail;
	return detail && name && { content: detail, label: (row: Row) => name(nameOf(props, row)) };
};

// The buttons that open a row and the one of the column menu share the column of actions, or get one of their own.
const actionsColumn = <Row,>({ columns, detail, labels }: Own<Row>): DataGridColumn<Row>[] => {
	const needed = labels.columns ?? (detail && labels.detail);
	const own = needed && !columns.some(({ slot }) => slot === "actions");
	return own === true ? [{ id: ownActions, header: "", slot: "actions" }] : [];
};

const menuButton = (name: string, id: string) => (
	<IconButton aria-label={name} className="baui-grid-columns" popoverTarget={id} variant="quiet">
		<Icon>
			<path d="M4 7h9M19 7h1M4 17h1M11 17h9M16 4.5v5M8 14.5v5" />
		</Icon>
	</IconButton>
);

interface Parts<Row> {
	/** The checkbox for the rows on this page. */
	checkbox: ReactElement | undefined;
	grid: Grid<Row>;
	menuId: string;
	/** The text for screen readers. It takes the focus when nothing else in the grid can. */
	statusRef: RefObject<HTMLParagraphElement | null>;
}

const table = <Row,>(
	{ sortName, ...props }: Own<Row>,
	{ checkbox, grid, menuId }: Omit<Parts<Row>, "statusRef">,
	message: ReactNode | undefined,
) => {
	const { columns, labels, rowId, rows } = props;
	const { opening, selection, view } = grid;
	const shown = [...pickColumn(props, selection), ...view.layout.shown];
	shown.push(...actionsColumn({ ...props, columns: shown }));
	return (
		<DataTable {...view.table} compact={columns.some(({ slot }) => slot !== undefined) && "controls"}>
			<GridHead
				checkbox={checkbox}
				columns={shown}
				layout={view.layout}
				menu={labels.columns && menuButton(labels.columns.button, menuId)}
				resizeLabel={labels.resize}
				sorting={view}
				sortName={sortName}
			/>
			<GridRows
				columns={shown}
				detail={detailOf(props)}
				message={message}
				opening={opening}
				rowId={rowId}
				rows={rows}
				shown={view.shown}
				waiting={view.busy && rows.length === 0 ? (view.pageSize ?? 5) : 0}
			/>
		</DataTable>
	);
};

// A failed or empty grid shows what the caller has for it.
const insteadOf = (failed: boolean, empty: boolean, slots: Record<"empty" | "error", ReactNode>) => {
	if (failed) {
		return slots.error;
	}
	return empty && slots.empty;
};

// The table with its pages, or what the caller shows instead.
const main = <Row,>(props: Own<Row> & Pick<DataGridProps<Row>, "empty" | "error">, parts: Parts<Row>) => {
	const { empty, error, labels } = props;
	const { pager, view } = parts.grid;
	const failed = filled(error);
	const instead = insteadOf(failed, view.empty, { empty, error });
	const status = statusText(labels, view, failed);
	const message = view.empty ? status : undefined;
	return (
		<>
			<p ref={parts.statusRef} aria-live="polite" className="baui-sr" tabIndex={-1}>
				{status}
			</p>
			{filled(instead) ? instead : table(props, parts, message)}
			{!failed && (!view.empty || view.elsewhere) && pages(pager, !view.empty && status)}
		</>
	);
};

// The checkbox for all rows on this page.
const everyRow = <Row,>(labels: DataGridLabels, { selection, view }: Grid<Row>) =>
	labels.selection && {
		checked: selection.whole,
		className: "baui-grid-pick",
		disabled: view.shown.length === 0,
		indeterminate: selection.some,
		label: <VisuallyHidden>{labels.selection.page}</VisuallyHidden>,
		onChange: selection.togglePage,
	};

const barOf = <Row,>(
	{ actions, labels }: Pick<DataGridProps<Row>, "actions" | "labels">,
	{ selection, view }: Grid<Row>,
) => {
	const { beyond, count, pickAll, picked, setPicked } = selection;
	const clear = () => {
		setPicked([]);
	};
	if (!labels.selection || picked.length === 0) {
		return undefined;
	}
	return {
		children: actions?.(picked, clear),
		labels: labels.selection,
		onClear: clear,
		onPickAll: beyond ? pickAll : undefined,
		text: labels.selection.count(count),
		total: view.range[2],
	};
};

/**
 * Sort and page many similar records. Describe each column once. Pass filtered rows, for example from a FilterBar.
 * Give it labels.columns, labels.selection, labels.detail or labels.resize, and people can also choose their columns,
 * act on several rows at once, open a row in place and set the widths. These four need scripts.
 *
 * @use Many records to sort, page and compare, such as all orders.
 * @instead DataTable for a few rows, or one you sort yourself.
 * @instead List when each row is one thing to open, not columns to compare.
 * @tip Put a search field and at most three filters above it. Order the columns by what people look for first, and keep
 * them under about seven. Hide the rest at first with defaultHiddenColumns.
 * @tip Turn on only the extras that people need every day. Most tables are better without any.
 * @tip To let people take the rows along, put a Link with download and an href from csvHref({ columns, rows }) above
 * the grid.
 * @avoid Several facts in one cell. Then nobody can sort by them, and phones have no room.
 */
const DataGrid = <Row,>({ actions, detail, empty, error, rowName, sortName, ...props }: DataGridProps<Row>) => {
	const { dir, hidden, labels, lang } = props;
	const menuId = useId();
	const { everyRef, lostRef, statusRef } = useHome();
	const grid = useGrid<Row>(props);
	const every = everyRow(labels, grid);
	const bar = barOf({ actions, labels }, grid);
	const checkbox = every && <Checkbox {...every} ref={everyRef} />;
	return (
		<div className="baui-data-grid" dir={dir} hidden={hidden} lang={lang}>
			{main({ ...props, detail, empty, error, rowName, sortName }, { checkbox, grid, menuId, statusRef })}
			{labels.columns && <ColumnMenu id={menuId} labels={labels.columns} layout={grid.view.layout} />}
			{every && (
				<p aria-live="polite" className="baui-sr">
					{bar?.text}
				</p>
			)}
			{bar && <GridBar {...bar} lostRef={lostRef} />}
		</div>
	);
};

export default DataGrid;
