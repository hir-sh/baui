import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";

type ChipGroupProps = ComponentPropsWithRef<"fieldset"> & {
	/** Visible question or name above the chips, such as "Why not? Optional". Leave it out and pass aria-label. */
	legend?: ReactNode;
};

/** Wrapping Chip children with one name: checkboxes for several picks, radios for one. Put required on the chips. */
const ChipGroup = ({ children, className, legend, ...props }: ChipGroupProps) => (
	<fieldset {...props} className={classes("baui-chips", className)}>
		{legend !== undefined && <legend>{legend}</legend>}
		{children}
	</fieldset>
);

export default ChipGroup;
