import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type BentoItemProps = ComponentPropsWithRef<"div"> & {
	/** Columns out of 12 in a wide Bento, from 60rem. Let each row add up to 12, such as 6 and 6, 3, 4 and 5, or 8 and 4. */
	columns?: 3 | 4 | 5 | 6 | 7 | 8 | 9 | 12;
	/** Height in rows of 13rem. A row grows when its content needs more. */
	rows?: 1 | 2;
	/** Width in a medium Bento, such as on a tablet. By default half for up to 6 columns and full above. A half without a neighbor fills its row, and so does the third of three equally high ones. */
	medium?: "half" | "full";
	/** Height in a medium Bento when it differs from rows. */
	mediumRows?: 1 | 2;
	/** Width in a narrow Bento, such as on a phone. Give two small neighbors half each to keep them side by side. There every item is as high as its content. */
	narrow?: "half" | "full";
};

/**
 * The place of one tile in a Bento. The Panel, Tile, Metric or other content inside fills it.
 *
 * @use How many columns and rows a tile of a Bento takes.
 * @tip Pair small tiles on phones with `narrow="half"`.
 * @avoid Rows that do not add up to 12 columns. They leave a hole.
 */
const BentoItem = ({
	className,
	columns = 6,
	medium = columns > 6 ? "full" : "half",
	narrow = "full",
	rows = 1,
	mediumRows = rows,
	...props
}: BentoItemProps): ReactElement => (
	<div
		{...props}
		className={classes("baui-bento-item", className)}
		data-columns={columns}
		data-medium={medium}
		data-medium-rows={mediumRows}
		data-narrow={narrow}
		data-rows={rows}
	/>
);

export default BentoItem;
