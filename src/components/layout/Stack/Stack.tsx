import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type StackProps = GroupProps & {
	/** Put every visible item side by side once the stack is this wide: sm 24rem, md 36rem, lg 48rem. */
	rowAt?: "sm" | "md" | "lg";
};

/** Space items vertically, or side by side with rowAt. Use gap="xs" to pair a label and a hint. */
const Stack = ({ className, gap, rowAt, ...props }: StackProps): ReactElement => (
	<div {...props} className={classes("baui-stack", className)} data-gap={gap} data-row={rowAt} />
);

export default Stack;
