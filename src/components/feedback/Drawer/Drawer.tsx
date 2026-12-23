import type { ComponentProps, ReactNode } from "react";

import Dialog from "@/components/feedback/Dialog";
import { classes } from "@/shared/classes";

type DrawerProps = ComponentProps<typeof Dialog> & {
	/** The inline edges follow the writing direction. Bottom opens a sheet. */
	edge?: "start" | "end" | "bottom";
	/** Content pinned under the scrolling body, one full-width row per child, such as a sheet's two actions. */
	footer?: ReactNode;
};

/**
 * Side panel or bottom sheet with the Dialog API. Give it a heading and closeLabel for a header that stays
 * in view while the body scrolls, or name it with aria-labelledby and include your own close action.
 */
const Drawer = ({ className, edge = "end", ...props }: DrawerProps) => (
	<Dialog {...props} className={classes("baui-drawer", className)} data-edge={edge} />
);

export default Drawer;
