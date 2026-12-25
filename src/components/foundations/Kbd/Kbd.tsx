import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * A key people press, such as Esc. For a combination, nest one Kbd per key inside an outer Kbd, as HTML does: Ctrl +
 * K. Write the key names in the reader's language and platform.
 *
 * @use A key to press, such as in a list of shortcuts.
 */
const Kbd = ({ className, ...props }: ComponentPropsWithRef<"kbd">): ReactElement => (
	<kbd {...props} className={classes("baui-kbd", className)} />
);

export default Kbd;
