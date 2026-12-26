import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * What people do on a page, such as "Mark as packed" beside a menu. The buttons stand in a line at the end of the
 * page's title. On phones they hold on to the bottom of the screen, where the thumb is, and take the place of a
 * Navbar's dock. Put it into the Shell, once per page, and give it one primary Button. A bar on a page that does not
 * show needs the hidden attribute, on itself or on the page, or it still takes the dock's place.
 *
 * @use The main things people do on a page, beside its title, such as "Mark as packed" next to a menu.
 * @instead Cluster for buttons inside a panel or at the end of a form.
 * @instead Toolbar for tools that work on selected text or rows.
 * @tip Give it one primary Button. Move the rest into a Menu.
 * @avoid Three or more buttons side by side. Nobody sees which one matters.
 */
const ActionBar = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-action-bar", className)} />
);

export default ActionBar;
