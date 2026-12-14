import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** List Step children in order. Set start for a flow that continues on another page. */
const Stepper = ({ className, ...props }: ComponentPropsWithRef<"ol">) => (
	<ol {...props} className={classes("baui-stepper", className)} />
);

export default Stepper;
