import { type CSSProperties, type ReactElement, useState } from "react";

import Button from "@/components/actions/Button";
import VisuallyHidden from "@/components/foundations/VisuallyHidden";
import ColumnHandle from "@/components/grid/ColumnHandle";
import { type GridLayout, isFixed, placeOf } from "@/shared/grid/columns";
import { nextDirection } from "@/shared/sorting";
import type { DataGridColumn, DataGridSort } from "@/types/grid";

type Widths = Readonly<Record<string, number>>;

interface GridHeadProps<Row> {
	/** The checkbox above those of the rows. */
	checkbox: ReactElement | undefined;
	columns: readonly DataGridColumn<Row>[];
	layout: Pick<GridLayout<DataGridColumn<Row>>, "firstWidths" | "setWidths" | "widths">;
	/** The button that opens the column menu. */
	menu: ReactElement | undefined;
	/** Name of the line that sets a column's width. Without it the widths stay. */
	resizeLabel: ((column: string) => string) | undefined;
	sorting: {
		changeSort: ((sort: DataGridSort) => void) | undefined;
		sort: DataGridSort | undefined;
	};
	/** Name of the sort buttons in a form. */
	sortName: string | undefined;
}

// DataTable reads the place of a date, of actions and of a checkbox in the header too. The other places are for records only.
const marks = <Row,>(column: DataGridColumn<Row>) => {
	const cell = placeOf(column);
	return {
		"data-align": cell === "amount" ? "end" : column.align,
		"data-cell": cell === "actions" || cell === "date" || cell === "select" ? cell : undefined,
	};
};

// Widths grow with the text.
const wide = (width: number | undefined): CSSProperties & { "--baui-table-column"?: string } =>
	width === undefined ? {} : { "--baui-table-column": `${String(width / 16)}rem` };

type Sorting<Row> = Pick<GridHeadProps<Row>, "sorting" | "sortName">;

// Without scripts, a named button submits the next order with its form. With them, the grid takes the press.
const sortButton = <Row,>(
	{ firstDirection = "ascending", header, id }: DataGridColumn<Row>,
	direction: DataGridSort["direction"] | undefined,
	{ sortName, sorting: { changeSort } }: Sorting<Row>,
) => {
	const next = nextDirection(direction, firstDirection);
	return (
		<Button
			{...(sortName !== undefined && { name: sortName, type: "submit", value: `${id}.${next}` })}
			onClick={(event) => {
				if (changeSort) {
					event.preventDefault();
					changeSort({ column: id, direction: next });
				}
			}}
		>
			{header}
		</Button>
	);
};

// The parts of a SortHeader, which holds nothing but its button. Here the line that sets the width follows it.
const namedCell = <Row,>(
	column: DataGridColumn<Row>,
	props: Sorting<Row>,
	{ line, width }: { line: ReactElement | undefined; width: number | undefined },
) => {
	const { header, id, sortable = false } = column;
	const { sort } = props.sorting;
	const direction = sortable && sort?.column === id ? sort.direction : undefined;
	return (
		<th
			key={id}
			{...marks(column)}
			// The name of a header leaves out the line at its end.
			aria-label={line && header}
			aria-sort={direction}
			className={sortable ? "baui-sort-header" : undefined}
			scope="col"
			style={wide(width)}
		>
			{sortable ? sortButton(column, direction, props) : header}
			{line}
		</th>
	);
};

// Above checkboxes and actions stands a control. A name beside it is only for screen readers.
const fixedCell = <Row,>(column: DataGridColumn<Row>, control: ReactElement | undefined) => {
	const { header, id } = column;
	if (header === "" && !control) {
		return <td key={id} {...marks(column)} />;
	}
	return (
		<th key={id} {...marks(column)} scope="col">
			{control && header !== "" ? <VisuallyHidden>{header}</VisuallyHidden> : header}
			{control}
		</th>
	);
};

/** The header of a DataGrid: names, sort buttons, lines that set the widths, the checkbox for a page of rows and the button of the column menu. */
const GridHead = <Row,>(props: GridHeadProps<Row>) => {
	const { checkbox, columns, layout, menu, resizeLabel } = props;
	const { firstWidths, setWidths, widths } = layout;
	const [draft, setDraft] = useState<Widths>();
	const shown = draft ?? widths;
	// The last one takes the room that is left, so every other edge follows the pointer.
	const last = columns.findLast((column) => !isFixed(column));
	const sized = (column: DataGridColumn<Row>) => column !== last && !isFixed(column);
	const withWidth = (id: string, width: number, cells: readonly number[]) => {
		const measured: Record<string, number> = {};
		for (const [index, cell] of cells.entries()) {
			const column = columns[index];
			if (column && sized(column)) {
				measured[column.id] = cell;
			}
		}
		return { ...measured, ...shown, [id]: width };
	};
	const withFirst = (id: string) => {
		const others = Object.entries(widths).filter(([column]) => column !== id);
		const first = firstWidths[id];
		return Object.fromEntries(first === undefined ? others : [...others, [id, first]]);
	};
	const handle = ({ header, id }: DataGridColumn<Row>, name: (column: string) => string) => (
		<ColumnHandle
			label={name(header)}
			onDrag={(width, cells) => {
				setDraft(width === undefined ? undefined : withWidth(id, width, cells));
			}}
			onResize={(width, cells) => {
				setDraft(undefined);
				setWidths(width === undefined ? withFirst(id) : withWidth(id, width, cells));
			}}
		/>
	);
	const cell = (column: DataGridColumn<Row>) => {
		if (isFixed(column)) {
			return fixedCell(column, column.rowSelect === true ? checkbox : menu);
		}
		const line = resizeLabel && sized(column) ? handle(column, resizeLabel) : undefined;
		return namedCell(column, props, { line, width: sized(column) ? shown[column.id] : undefined });
	};
	return (
		<thead>
			<tr>{columns.map((column) => cell(column))}</tr>
		</thead>
	);
};

export default GridHead;
