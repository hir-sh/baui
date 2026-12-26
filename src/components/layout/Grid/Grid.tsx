import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type GridProps = GroupProps & {
	/** Number of equal columns. With minColumnWidth it is the most the grid shows. */
	columns?: 1 | 2 | 3 | 4 | 5 | 6;
	/** Narrowest column (xs 8rem, sm 12rem, md 16rem, lg 20rem); the grid drops a column before going below it. */
	minColumnWidth?: "xs" | "sm" | "md" | "lg";
};

/**
 * Tiles and cards in equal columns. Leave columns unset to fit as many as the width allows.
 *
 * @use Cards or fields of the same kind in equal columns, such as team members, prices or two short fields.
 * @instead Bento when some tiles matter more than others.
 * @instead Cluster for buttons and badges in a row.
 * @avoid Numbers in four equal boxes on top of a start page. A Bento gives the main one more room.
 */
const Grid = ({ className, columns, gap, minColumnWidth, ...props }: GridProps): ReactElement => (
	<div
		{...props}
		className={classes("baui-grid", className)}
		data-columns={columns}
		data-gap={gap}
		data-min={minColumnWidth}
	/>
);

export default Grid;
