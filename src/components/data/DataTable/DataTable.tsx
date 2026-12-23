import type { ComponentPropsWithRef } from "react";

import RecordTable from "@/components/data/RecordTable";
import { classes } from "@/shared/classes";

type TableProps = ComponentPropsWithRef<"table"> & {
	/** Reflow rows marked with data-cell into compact records when the table is narrow. A header with sort buttons or a checkbox keeps its columns, unless you set "controls": then these controls stay above the records. */
	compact?: boolean | "controls";
	/** Props for the scroll area around the table, e.g. a ref to move focus to the results. */
	scrollProps?: ComponentPropsWithRef<"div">;
};

/** Supply a caption or accessible name. For compact records, mark cells with data-cell="id", "primary", "secondary", "date", "status" or "amount". Mark the date header too. Compact previews hide static dates on narrow screens. With compact="controls", a date with a sort button or an action stays visible. Mark the column of row checkboxes with data-cell="select", with visually hidden labels, and the column of row buttons or menus with data-cell="actions", in the header too. Use SortHeader for sortable columns. Set aria-busy while rows update, with a status message. A checked checkbox in a row's first cell marks the row as selected. */
const DataTable = ({ compact, scrollProps, ...props }: TableProps) => (
	<div
		dir={props.dir}
		hidden={props.hidden}
		{...scrollProps}
		className={classes("baui-table-scroll", scrollProps?.className)}
		tabIndex={scrollProps?.tabIndex ?? 0}
	>
		<RecordTable {...props} compact={compact} />
	</div>
);

export default DataTable;
