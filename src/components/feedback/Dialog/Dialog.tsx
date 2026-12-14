import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Name with aria-labelledby. Match id to a Button with command="show-modal" and commandfor. Include a close action. */
const Dialog = ({ className, ...props }: ComponentPropsWithRef<"dialog">) => (
	<dialog className={classes("baui-dialog", className)} {...props} />
);

export default Dialog;
