import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

/** List InboxThread links in reading order. Name the list with aria-labelledby. */
const Inbox = ({ className, ...props }: ComponentPropsWithRef<"ul">) => (
	<ul className={classes("baui-inbox", className)} {...props} />
);

export default Inbox;
