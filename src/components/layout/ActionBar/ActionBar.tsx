import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * What people do on a page, such as "Mark as packed" beside a menu. The buttons stand in a line at the end of the
 * page's title. On phones they hold on to the bottom of the screen, where the thumb is, and take the place of a
 * Navbar's dock. Put it into the Shell, once per page, and give it one primary Button. A bar on a page that does not
 * show needs the hidden attribute, on itself or on the page, or it still takes the dock's place.
 */
const ActionBar = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-action-bar", className)} />
);

export default ActionBar;
