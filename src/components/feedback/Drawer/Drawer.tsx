import type { ComponentProps } from "react";

import Dialog from "@/components/feedback/Dialog";
import { classes } from "@/shared/classes";

type DrawerProps = ComponentProps<typeof Dialog> & {
	/** The inline edges follow the writing direction. Bottom opens a sheet, as every edge does on a phone. */
	edge?: "start" | "end" | "bottom";
};

/**
 * Side panel or bottom sheet with the Dialog API. Give it a heading and closeLabel for a header that stays in view
 * while the body scrolls, or name it with aria-labelledby and include your own close action.
 *
 * @use More about something on the page, or a longer form, without leaving the page, such as filters or a new product.
 * @instead Dialog for a short question or a task of a few fields.
 * @instead SplitLayout when people go through many items one after another.
 * @avoid A drawer for one or two fields, or one that opens another.
 */
const Drawer = ({ className, edge = "end", ...props }: DrawerProps) => (
	<Dialog {...props} className={classes("baui-drawer", className)} data-edge={edge} />
);

export default Drawer;
