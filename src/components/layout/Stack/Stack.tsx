import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

/** Space items vertically. Use gap="xs" to pair a label and a hint. */
const Stack = ({ className, gap, ...props }: GroupProps): ReactElement => (
	<div {...props} className={classes("baui-stack", className)} data-gap={gap} />
);

export default Stack;
