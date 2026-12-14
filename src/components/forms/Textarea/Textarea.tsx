import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Set rows for a fixed initial height or omit it to grow with the content. */
const Textarea = ({ className, ...props }: ComponentPropsWithRef<"textarea">): ReactElement => (
	<textarea {...props} className={classes("baui-textarea", className)} />
);

export default Textarea;
