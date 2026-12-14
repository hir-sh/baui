import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/** Short written status. Tone adds a redundant visual cue. */
const Badge = ({
	className,
	tone,
	...props
}: ComponentPropsWithRef<"span"> & { tone?: "success" | "danger" | "warning" | "info" }): ReactElement => (
	<span {...props} className={classes("baui-badge", className)} data-tone={tone} />
);

export default Badge;
