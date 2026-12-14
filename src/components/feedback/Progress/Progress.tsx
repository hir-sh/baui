import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Supply a label. Omit value for indeterminate progress. */
const Progress = ({ className, ...props }: ComponentPropsWithRef<"progress">) => (
	<progress className={classes("baui-progress", className)} {...props} />
);

export default Progress;
