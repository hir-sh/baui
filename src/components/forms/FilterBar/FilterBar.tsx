import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Group related controls in a form. Provide a legend or aria-label. */
const FilterBar = ({ className, ...props }: ComponentPropsWithRef<"fieldset">) => (
	<fieldset {...props} className={classes("baui-filters", className)} />
);

export default FilterBar;
