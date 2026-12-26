import type { ComponentPropsWithRef, ReactElement } from "react";

import { classes } from "@/shared/classes";

/**
 * Decorative line art. Pass SVG children and put the accessible name on the enclosing control.
 *
 * @use A small line drawing that helps to find a control or a row faster.
 * @instead IconTile when the symbol stands alone at the start of a card or a row.
 * @tip Take all icons from one line set, such as Lucide, with 24 by 24 units.
 * @avoid Icons from several sets, or one beside every text.
 */
const Icon = ({ className, ...props }: ComponentPropsWithRef<"svg">): ReactElement => (
	<svg aria-hidden="true" viewBox="0 0 24 24" {...props} className={classes("baui-icon", className)} />
);

export default Icon;
