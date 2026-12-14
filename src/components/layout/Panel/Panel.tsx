import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

type PanelProps = ComponentPropsWithRef<"section"> & { fullWidth?: boolean };

/** Label the section with aria-labelledby. Use fullWidth for tables or reports. */
const Panel = ({ className, fullWidth, ...props }: PanelProps): ReactElement => (
	<section {...props} className={classes("baui-panel", className)} data-full-width={fullWidth} />
);

export default Panel;
