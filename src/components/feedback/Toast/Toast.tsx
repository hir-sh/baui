import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Keep one toast mounted. Update children to announce a message and clear them to dismiss. */
const Toast = ({ className, ...props }: ComponentPropsWithRef<"output">) => (
	<output className={classes("baui-toast", className)} {...props} />
);

export default Toast;
