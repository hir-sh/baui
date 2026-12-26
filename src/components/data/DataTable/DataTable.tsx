import type { ComponentPropsWithRef } from "react";

import RowTable from "@/components/data/RowTable";
import TableScroll from "@/components/data/TableScroll";

type TableProps = ComponentPropsWithRef<"table"> & {
	/** Reflow rows marked with data-cell into compact records when the table is narrow. A header with sort buttons or a checkbox keeps its columns, unless you set "controls": then these controls stay above the records. */
	compact?: boolean | "controls";
	/** Closer rows with lines between them, for long tables. Compact records keep their height, with lines and smaller pictures. */
	dense?: boolean;
	/** Keep the header in view while the rows scroll. Limit the height of the scroll area through scrollProps, or the header leaves with the page. */
	stickyHeader?: boolean;
	/** Keep the first column, the last or both in view while a wide table scrolls sideways. Kept columns should take less than half the width together. A first column marked with data-cell="select" keeps the next one too. A cell across several columns scrolls along, and so do all of them in an area narrower than 14em, such as a phone with large text. Compact records have no columns to keep. On a surface of your own, set --baui-table-row in its style to the color there. */
	stickyColumn?: "both" | "first" | "last";
	/** Let a press anywhere in a row follow the link, or press the button, in its th with scope="row". Controls in the other cells, checkboxes and row actions keep their own press, and with Ctrl, Command or Shift the link opens in a new tab. The link stays the way in for keyboards, screen readers and people without scripts. */
	pressableRows?: boolean;
	/** Props for the scroll area around the table, e.g. a ref to move focus to the results. */
	scrollProps?: ComponentPropsWithRef<"div">;
};

/**
 * Supply a caption or accessible name. For compact records, mark cells with data-cell="id", "primary", "secondary",
 * "date", "status" or "amount". Mark the date header too. Compact previews hide static dates on narrow screens. With
 * compact="controls", a date with a sort button or an action stays visible. Mark the column of row checkboxes with
 * data-cell="select", with visually hidden labels, and the column of row buttons or menus with data-cell="actions",
 * in the header too. Any other column can be a data-cell="field" with its name in data-label, which gives it a line
 * of its own in the record. Set data-align="end" on the header and the cells of a column of numbers. Put totals in a
 * tfoot with the same markers. Use SortHeader for sortable columns. Set aria-busy while rows update, with a status
 * message. A checked checkbox in a row's first cell marks the row as selected. More about a row can open below it, in a
 * row of its own with one cell that has colSpan and data-cell="detail". A checkbox in there selects nothing.
 *
 * @use A few rows with columns to compare, such as the last orders or the lines of an invoice.
 * @instead DataGrid when people sort and page through many records.
 * @instead List for people, files or tasks to open one by one.
 * @instead DescriptionList for the facts about a single thing.
 * @tip Set `compact` and name each cell with `data-cell`, so rows turn into short records on phones.
 * @avoid A plan for a week, or any cell with several entries. Use an EventCalendar or a List for each day.
 * @avoid Leaving out `compact` when the columns do not fit on a phone. The table then scrolls sideways.
 */
const DataTable = ({ scrollProps, stickyColumn, stickyHeader = false, ...props }: TableProps) => (
	<TableScroll
		dir={props.dir}
		hidden={props.hidden}
		{...scrollProps}
		stickyColumn={stickyColumn}
		stickyHeader={stickyHeader}
	>
		<RowTable {...props} />
	</TableScroll>
);

export default DataTable;
