import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type GridProps = GroupProps & { columns?: 1 | 2 | 3 | 4 };

/** Leave columns unset to fit as many equal tracks as the available width allows. */
const Grid = ({ className, columns, gap, ...props }: GridProps): ReactElement => (
	<div {...props} className={classes("baui-grid", className)} data-columns={columns} data-gap={gap} />
);

export default Grid;
