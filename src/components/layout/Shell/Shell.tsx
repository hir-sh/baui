import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type ShellProps = ComponentPropsWithRef<"div"> & {
	/** narrow centers a page of one column, such as a form, settings or an article. The header keeps the full width. */
	width?: "narrow" | undefined;
};

/**
 * Center the header and page inside the same gutters. A Sidebar or sidebar Navbar first stands beside the header and
 * the page.
 *
 * @use The frame of every page, inside Theme.
 */
const Shell = ({ className, width, ...props }: ShellProps): ReactElement => (
	<div {...props} className={classes("baui-shell", className)} data-width={width} />
);

export default Shell;
