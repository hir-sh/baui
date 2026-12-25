import type { ComponentPropsWithRef, ReactNode } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";
import { nextDirection } from "@/shared/sorting";

type Direction = "ascending" | "descending";

type SortProps = Omit<ComponentPropsWithRef<"th">, "aria-sort"> & {
	/** Only the sorted column gets a direction. Update it when the displayed rows change. */
	direction?: Direction | undefined;
	/** Runs with the next direction when people press the column button. Sort the rows, then pass it back as direction. */
	onSort?: ((direction: Direction) => void) | undefined;
	/** Direction of the first press on an unsorted column, such as descending for newest first. Defaults to ascending. */
	firstDirection?: Direction | undefined;
	/** Set type="submit", name and value for server sorting, or use onSort to reorder local rows. */
	buttonProps?: Omit<ComponentPropsWithRef<typeof Button>, "children">;
	/** Content after the button, such as a small button that explains the column. Name the header with aria-label then, or its name includes that content. */
	end?: ReactNode;
};

/**
 * Place in a DataTable header row. Use a visible column name. Keep sorting in the data source.
 *
 * @use The head of a column people can sort, in a DataTable.
 * @instead DataGrid to have the sorting done for you.
 */
const SortHeader = ({
	buttonProps,
	children,
	className,
	direction,
	end,
	firstDirection = "ascending",
	onSort,
	scope = "col",
	...props
}: SortProps) => (
	<th {...props} aria-sort={direction} className={classes("baui-sort-header", className)} scope={scope}>
		<Button
			{...buttonProps}
			onClick={chain(() => onSort?.(nextDirection(direction, firstDirection)), buttonProps?.onClick)}
		>
			{children}
		</Button>
		{end}
	</th>
);

export default SortHeader;
