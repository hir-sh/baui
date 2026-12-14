import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type TableProps = ComponentPropsWithRef<"table"> & { compact?: boolean; scrollProps?: ComponentPropsWithRef<"div"> };

/** Supply a caption or accessible name. For compact records, mark cells with data-cell="id", "primary", "secondary", "date", "status" or "amount". Mark the date header too. Compact previews hide static dates on narrow screens. Use SortHeader for sortable columns. */
const DataTable = ({ className, compact, scrollProps, ...props }: TableProps) => (
	<div
		dir={props.dir}
		hidden={props.hidden}
		{...scrollProps}
		className={classes("baui-table-scroll", scrollProps?.className)}
		tabIndex={scrollProps?.tabIndex ?? 0}
	>
		<table {...props} className={classes("baui-table", className)} data-compact={compact} />
	</div>
);

export default DataTable;
