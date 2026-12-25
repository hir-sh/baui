/** What a column needs to find its place among the others. */
export interface Placed {
	id: string;
	rowSelect?: boolean | undefined;
	slot?: string | undefined;
}

/** What people chose about the columns of a grid, for the table and for a file made from it. */
export interface ColumnChoice {
	/** Column ids in reading order. Checkboxes stay first and actions last. A column that is missing here follows the one before it in columns. */
	columnOrder?: readonly string[] | undefined;
	/** Ids of the columns to leave out. */
	hiddenColumns?: readonly string[] | undefined;
}

/** Which columns of a grid show, in which order and how wide. */
export interface GridLayout<Column> {
	/** Every column in its order, also the hidden ones. */
	all: readonly Column[];
	/** Widths that a double press brings back. A column without one fits its content. */
	firstWidths: Readonly<Record<string, number>>;
	hidden: readonly string[];
	setHidden: (hidden: string[]) => void;
	setOrder: (order: string[]) => void;
	setWidths: (widths: Record<string, number>) => void;
	shown: readonly Column[];
	widths: Readonly<Record<string, number>>;
}

/** Value of data-cell, which tells a DataTable the place of a cell. */
export const placeOf = <Column extends Placed>({ rowSelect, slot }: Column): Column["slot"] | "select" =>
	rowSelect === true ? "select" : slot;

/** Id of the column that a grid adds at its end, for the buttons that open a row and the one of the column menu. */
export const ownActions = "baui-actions";

/** Whether a column keeps its place: the checkboxes at the start and the actions at the end. */
export const isFixed = ({ rowSelect, slot }: Placed) => rowSelect === true || slot === "actions";

/** The columns in the chosen order. It skips ids that no longer exist, and a new column follows the one before it. */
export const orderColumns = <Column extends Placed>(columns: readonly Column[], order?: readonly string[]) => {
	const movable = columns.filter((column) => !isFixed(column));
	const sorted = [...new Set(order)].flatMap((id) => movable.filter((column) => column.id === id));
	for (const [index, column] of movable.entries()) {
		if (!sorted.includes(column)) {
			const before = movable[index - 1];
			sorted.splice(before ? sorted.indexOf(before) + 1 : 0, 0, column);
		}
	}
	return columns.flatMap((column) => (isFixed(column) ? [column] : sorted.splice(0, 1)));
};

/** The columns that show, in the chosen order. */
export const shownColumns = <Column extends Placed>(
	columns: readonly Column[],
	{ columnOrder, hiddenColumns }: ColumnChoice,
) => orderColumns(columns, columnOrder).filter(({ id }) => hiddenColumns?.includes(id) !== true);
