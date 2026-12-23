import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type RecordTableProps = ComponentPropsWithRef<"table"> & {
	compact: boolean | "controls" | undefined;
};

/** The table inside DataTable. Its styles place a row's checkbox and actions, and keep the header's controls above records. */
const RecordTable = ({ className, compact, ...props }: RecordTableProps) => (
	<table {...props} className={classes("baui-table", className)} data-compact={compact} />
);

export default RecordTable;
