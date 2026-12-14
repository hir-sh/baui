import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** Match id to the button's popoverTarget. Auto mode supports Escape and outside clicks. */
const Popover = ({ className, popover = "auto", ...props }: ComponentPropsWithRef<"section"> & { id: string }) => (
	<section className={classes("baui-popover", className)} popover={popover} {...props} />
);

export default Popover;
