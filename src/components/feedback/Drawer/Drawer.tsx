import type { ComponentProps } from "react";

import Dialog from "@/components/feedback/Dialog";
import { classes } from "@/shared/classes";

type DrawerProps = ComponentProps<typeof Dialog> & {
	/** The inline edges follow the writing direction. Bottom opens a sheet. */
	edge?: "start" | "end" | "bottom";
};

/** Side panel or bottom sheet with the Dialog state API. Name the dialog and include a close button. */
const Drawer = ({ className, edge = "end", ...props }: DrawerProps) => (
	<Dialog {...props} className={classes("baui-drawer", className)} data-edge={edge} />
);

export default Drawer;
