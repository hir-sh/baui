import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type TableScrollProps = ComponentPropsWithRef<"div"> & {
	stickyColumn: "both" | "first" | "last" | undefined;
	stickyHeader: boolean;
};

/** The scroll area around DataTable's table. Its styles keep the header and the edge columns in view, set off a totals row and give labelled fields a line of their own in records. */
const TableScroll = ({ className, stickyColumn, stickyHeader, tabIndex = 0, ...props }: TableScrollProps) => (
	<div
		{...props}
		className={classes("baui-table-scroll", className)}
		data-sticky-column={stickyColumn}
		data-sticky-header={stickyHeader ? "" : undefined}
		tabIndex={tabIndex}
	/>
);

export default TableScroll;
