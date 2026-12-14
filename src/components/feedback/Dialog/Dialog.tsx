import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Name with aria-labelledby. Call ref.current.showModal() and include a form with method="dialog". */
const Dialog = ({ className, ...props }: ComponentPropsWithRef<"dialog">) => (
	<dialog className={classes("aui-dialog", className)} {...props} />
);

export default Dialog;
