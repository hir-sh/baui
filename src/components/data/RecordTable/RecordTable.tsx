import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type RecordTableProps = ComponentPropsWithRef<"table"> & {
	compact: boolean | "controls" | undefined;
	dense: boolean | undefined;
};

/** The table inside DataTable. Its styles place a row's checkbox and actions, and keep the header's controls above records. */
const RecordTable = ({ className, compact, dense, ...props }: RecordTableProps) => (
	<table {...props} className={classes("baui-table", className)} data-compact={compact} data-dense={dense} />
);

export default RecordTable;
