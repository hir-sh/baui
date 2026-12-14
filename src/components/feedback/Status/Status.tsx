import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type StatusProps = ComponentPropsWithRef<"output"> & { tone?: "info" | "success" | "warning" };

/** Mount an empty output first, then update children for polite announcements. */
const Status = ({ className, tone = "info", ...props }: StatusProps) => (
	<output className={classes("baui-notice", className)} data-tone={tone} {...props} />
);

export default Status;
