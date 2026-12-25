import { Fragment, type ReactNode, useId, useSyncExternalStore } from "react";

import IconButton from "@/components/actions/IconButton";
import Skeleton from "@/components/feedback/Skeleton";
import { filled } from "@/shared/content";
import { isFixed, ownActions, placeOf } from "@/shared/grid/columns";
import type { DataGridColumn } from "@/types/grid";

interface GridRowsProps<Row> {
	columns: readonly DataGridColumn<Row>[];
	/** What a row shows below it, and the name of the button that opens it. */
	detail: { content: (row: Row) => ReactNode; label: (row: Row) => string } | undefined;
	/** Shown in one line instead of rows and totals. */
	message: ReactNode | undefined;
	/** Ids of the open rows. */
	opening: { expanded: readonly string[]; setExpanded: (expanded: string[]) => void };
	rowId: (row: Row) => string;
	/** All rows, for the totals. */
	rows: readonly Row[];
	/** The rows on this page. */
	shown: readonly Row[];
	/** Number of placeholders, while no row has arrived. */
	waiting: number;
}

type Cell<Row> = DataGridColumn<Row> & {
	/** No row has a button here. Records and totals keep no room for it. */
	spare?: boolean;
};

const cell = <Row,>(column: Cell<Row>, content: ReactNode) => {
	const { align, header, id, rowHeader, slot, spare } = column;
	const marks = {
		className: spare === true ? "baui-grid-spare" : undefined,
		"data-align": align,
		"data-cell": spare === true ? undefined : placeOf(column),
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

// It takes the room of one line of text. A record gives a cell only the width of its content, so it brings its own.
const wait = <Row,>(column: DataGridColumn<Row>) => !isFixed(column) && <Skeleton className="baui-grid-wait" />;

// Placeholders keep the height of a full page until the first rows arrive.
const placeholders = <Row,>(columns: readonly DataGridColumn<Row>[], count: number) =>
	Array.from({ length: count }, (_, index) => (
		<tr key={`placeholder-${String(index)}`} aria-hidden="true">
			{columns.map((column) => cell({ ...column, rowHeader: false }, wait(column)))}
		</tr>
	));

// A sum of rows that have not arrived would read as a real zero.
const total = <Row,>(column: DataGridColumn<Row>, { rows, waiting }: GridRowsProps<Row>) => {
	if (typeof column.footer !== "function") {
		return column.footer;
	}
	return waiting > 0 ? wait(column) : column.footer(rows);
};

// The page of a server holds every detail for people without scripts. Afterwards only the open ones stay.
const subscribe = () => () => undefined;

interface Detail {
	content: ReactNode;
	id: string;
	label: string;
	open: boolean;
	press: () => void;
}

const toggle = ({ id, label, open, press }: Detail) => (
	<IconButton
		aria-controls={open ? id : undefined}
		aria-expanded={open}
		aria-label={label}
		className="baui-grid-toggle"
		variant="quiet"
		onClick={press}
	>
		<span aria-hidden="true" className="baui-chevron" />
	</IconButton>
);

// The button that opens a row stands after its actions.
const rowLine = <Row,>(columns: GridRowsProps<Row>["columns"], row: Row, detail: Detail | undefined) => (
	<tr>
		{columns.map((column) => {
			const content = column.cell ? column.cell(row) : column.value?.(row);
			return cell(
				column,
				detail && column.slot === "actions" ? (
					<>
						{content}
						{toggle(detail)}
					</>
				) : (
					content
				),
			);
		})}
	</tr>
);

const detailLine = ({ content, id, open }: Detail, columns: number) => (
	<tr className={open ? undefined : "baui-grid-closed"} id={id}>
		<td colSpan={columns} data-cell="detail">
			<div>{content}</div>
		</td>
	</tr>
);

const totals = <Row,>(columns: readonly Cell<Row>[], props: GridRowsProps<Row>) => (
	<tfoot>
		<tr>{columns.map((column) => cell(column, total(column, props)))}</tr>
	</tfoot>
);

const message = (columns: number, text: ReactNode) => (
	<tbody>
		<tr>
			<td className="baui-grid-none" colSpan={columns}>
				{text}
			</td>
		</tr>
	</tbody>
);

// What the row shows below it. It may have nothing more to show.
const detailOf = <Row,>({ detail, opening, rowId }: GridRowsProps<Row>, row: Row, baseId: string) => {
	const { expanded, setExpanded } = opening;
	const content = detail?.content(row);
	if (!detail || !filled(content)) {
		return undefined;
	}
	const id = rowId(row);
	const open = expanded.includes(id);
	return {
		content,
		// An id must not hold a space.
		id: `${baseId}-${encodeURIComponent(id)}`,
		label: detail.label(row),
		open,
		press: () => {
			setExpanded(open ? expanded.filter((other) => other !== id) : [...expanded, id]);
		},
	};
};

/** The rows of a DataGrid with their details and totals, or one line of text instead. */
const GridRows = <Row,>(props: GridRowsProps<Row>) => {
	const { detail, message: text, rowId, shown, waiting } = props;
	const columns = props.columns.map((column) => ({ ...column, spare: !detail && column.id === ownActions }));
	const baseId = useId();
	const scripted = useSyncExternalStore(
		subscribe,
		() => true,
		() => false,
	);
	if (text !== undefined) {
		return message(columns.length, text);
	}
	return (
		<>
			<tbody>
				{placeholders(columns, waiting)}
				{shown.map((row) => {
					const more = detailOf(props, row, baseId);
					return (
						<Fragment key={rowId(row)}>
							{rowLine(columns, row, more)}
							{more && (more.open || !scripted) && detailLine(more, columns.length)}
						</Fragment>
					);
				})}
			</tbody>
			{columns.some(({ footer }) => filled(footer)) && totals(columns, props)}
		</>
	);
};

export default GridRows;
