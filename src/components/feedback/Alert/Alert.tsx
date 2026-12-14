import type { ComponentPropsWithRef } from "react";

import { classes } from "@/shared/classes";

type AlertProps = ComponentPropsWithRef<"div"> & { tone?: "error" | "warning" };

/** Reserve assertive announcements for urgent errors and include a correction. */
const Alert = ({ className, tone = "error", ...props }: AlertProps) => (
	<div className={classes("baui-notice", className)} data-tone={tone} role="alert" {...props} />
);

export default Alert;
