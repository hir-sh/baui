import { useControlled } from "@/hooks/useControlled";
import { type GridLayout, orderColumns, shownColumns } from "@/shared/grid/columns";
import type { DataGridColumn } from "@/types/grid";

export interface LayoutProps {
	/** Column ids in reading order. Omit it to let the grid keep what people choose in the column menu. A column that is missing here follows the one before it in columns. Checkboxes stay first and actions last. */
	columnOrder?: readonly string[] | undefined;
	/** First order when columnOrder is not controlled. */
	defaultColumnOrder?: readonly string[] | undefined;
	/** Called with the ids of all columns that can move, also the hidden ones, after a move in the column menu. */
	onColumnOrderChange?: ((order: string[]) => void) | undefined;
	/** Ids of the hidden columns. Omit it to let the grid keep what people choose in the column menu. */
	hiddenColumns?: readonly string[] | undefined;
	/** Columns hidden at first when hiddenColumns is not controlled. */
	defaultHiddenColumns?: readonly string[] | undefined;
	/** Called with the ids of the hidden columns when people show or hide one. */
	onHiddenColumnsChange?: ((hidden: string[]) => void) | undefined;
	/** Width of each column by its id, in pixels at a text size of 100%, so it grows with larger text. The last column always takes the room that is left. Only the table uses it, not the compact records. */
	columnWidths?: Readonly<Record<string, number>> | undefined;
	/** First widths when columnWidths is not controlled. A double press on the edge of a column brings back its width from here, or else the one that fits its content. */
	defaultColumnWidths?: Readonly<Record<string, number>> | undefined;
	/** Called with all widths once people let go of a column's edge. The first change also fixes the other columns, so only one edge moves. */
	onColumnWidthsChange?: ((widths: Record<string, number>) => void) | undefined;
}

const none: readonly string[] = [];

/** Which columns show, in which order and how wide. The caller controls each part or leaves it to the grid. The other props come back. */
export const useLayout = <Row, Table>(
	columns: readonly DataGridColumn<Row>[],
	{
		columnOrder,
		columnWidths,
		defaultColumnOrder,
		defaultColumnWidths = {},
		defaultHiddenColumns = none,
		hiddenColumns,
		onColumnOrderChange,
		onColumnWidthsChange,
		onHiddenColumnsChange,
		...table
	}: LayoutProps & Table,
) => {
	const [order, setOrder] = useControlled<string[], readonly string[] | undefined>(
		columnOrder,
		() => defaultColumnOrder,
		onColumnOrderChange,
	);
	const [hidden, setHidden] = useControlled<string[], readonly string[]>(
		hiddenColumns,
		() => defaultHiddenColumns,
		onHiddenColumnsChange,
	);
	const [widths, setWidths] = useControlled<Record<string, number>, Readonly<Record<string, number>>>(
		columnWidths,
		() => defaultColumnWidths,
		onColumnWidthsChange,
	);
	const layout: GridLayout<DataGridColumn<Row>> = {
		all: orderColumns(columns, order),
		firstWidths: defaultColumnWidths,
		hidden,
		setHidden,
		setOrder,
		setWidths,
		shown: shownColumns(columns, { columnOrder: order, hiddenColumns: hidden }),
		widths,
	};
	return { layout, table };
};
