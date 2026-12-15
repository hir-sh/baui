import type { ComponentPropsWithRef } from "react";

import Button from "@/components/actions/Button";
import { classes } from "@/shared/classes";
import { chain } from "@/shared/events";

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
};

const reverse = { ascending: "descending", descending: "ascending" } as const;

/** Place in a DataTable header row. Use a visible column name. Keep sorting in the data source. */
const SortHeader = ({
	buttonProps,
	children,
	className,
	direction,
	firstDirection = "ascending",
	onSort,
	scope = "col",
	...props
}: SortProps) => (
	<th {...props} aria-sort={direction} className={classes("baui-sort-header", className)} scope={scope}>
		<Button
			{...buttonProps}
			onClick={chain(
				() => onSort?.(direction === undefined ? firstDirection : reverse[direction]),
				buttonProps?.onClick,
			)}
		>
			{children}
		</Button>
	</th>
);

export default SortHeader;
