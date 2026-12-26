import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Separate topics inside a Panel or Stack. Set aria-orientation="vertical" between items in a row.
 *
 * @use A thin line between topics where space alone does not separate them.
 * @instead Stack with a larger `gap`. Space is enough most of the time.
 * @avoid A line between all rows or panels. Let the space part them.
 */
const Divider = ({ className, ...props }: ComponentPropsWithRef<"hr">): ReactElement => (
	<hr {...props} className={classes("baui-divider", className)} />
);

export default Divider;
