import type { ReactElement } from "react";

import { classes } from "@/shared/classes";
import type { GroupProps } from "@/types/layout";

type StackProps = GroupProps & {
	/** Center the items and their text, such as the title and the buttons of a landing page. */
	align?: "center";
	/** Put every visible item side by side once the stack is this wide: sm 24rem, md 36rem, lg 48rem. */
	rowAt?: "sm" | "md" | "lg";
};

/**
 * Space items vertically, or side by side with rowAt. Use gap="xs" to pair a label and a hint.
 *
 * @use Things below each other with even space, in a page, a panel or a form.
 * @instead Cluster for things in a row.
 * @instead Grid for columns.
 * @tip Use a small `gap` inside a group and a larger one between groups. The space shows what belongs together.
 * @avoid The same `gap` everywhere. Then nothing belongs together.
 */
const Stack = ({ align, className, gap, rowAt, ...props }: StackProps): ReactElement => (
	<div {...props} className={classes("baui-stack", className)} data-align={align} data-gap={gap} data-row={rowAt} />
);

export default Stack;
