import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Center the header and page inside the same gutters. A Sidebar or sidebar Navbar first stands beside the header and
 * the page.
 *
 * @use The frame of every page, inside Theme.
 */
const Shell = ({ className, ...props }: ComponentPropsWithRef<"div">): ReactElement => (
	<div {...props} className={classes("baui-shell", className)} />
);

export default Shell;
