import type { ComponentPropsWithRef, ReactNode } from "react";

import { classes } from "@/shared/classes";
import { groupRole } from "@/shared/content";

type ChipGroupProps = ComponentPropsWithRef<"fieldset"> & {
	/** Visible question or name above the chips, such as "Why not? Optional". Leave it out and pass aria-label, or neither in a FieldGroup. */
	legend?: ReactNode;
};

/**
 * Wrapping Chip children with one name: checkboxes for several picks, radios for one. Put required on the chips.
 *
 * @use Several Chips that belong together, such as the filters of a list.
 * @instead FieldGroup when the question needs a note or can have an error, with the ChipGroup in it and no legend here.
 * @instead Segmented for two to four views of which one is always on.
 * @instead Select when there are more than about eight.
 * @avoid Two topics in one group, such as sizes and colors.
 */
const ChipGroup = ({ children, className, legend, ...props }: ChipGroupProps) => (
	<fieldset
		role={groupRole(legend, props["aria-label"], props["aria-labelledby"])}
		{...props}
		className={classes("baui-chips", className)}
	>
		{legend !== undefined && <legend>{legend}</legend>}
		{children}
	</fieldset>
);

export default ChipGroup;
