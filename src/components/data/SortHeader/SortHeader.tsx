import type { ComponentPropsWithRef } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";

type SortProps = Omit<ComponentPropsWithRef<"th">, "aria-sort"> & {
	/** Only the sorted column gets a direction. Update it when the displayed rows change. */
	direction?: "ascending" | "descending";
	/** Set type="submit", name and value for server sorting, or use onClick to reorder local rows. */
	buttonProps?: Omit<ComponentPropsWithRef<typeof Button>, "children">;
};

/** Place in a DataTable header row. Use a visible column name. Keep sorting in the data source. */
const SortHeader = ({ buttonProps, children, className, direction, scope = "col", ...props }: SortProps) => (
	<th {...props} aria-sort={direction} className={classes("baui-sort-header", className)} scope={scope}>
		<Button {...buttonProps}>{children}</Button>
	</th>
);

export default SortHeader;
